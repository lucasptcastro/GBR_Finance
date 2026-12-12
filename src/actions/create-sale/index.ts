"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import {
  bankAccountsTable,
  salesTable,
  stockMovementsTable,
} from "@/db/schema";
import { protectedActionClient } from "@/lib/next-safe-action";
import { assertNonNegativeStock, ensureEggTrayItem } from "@/lib/stock";

import { createSaleSchema } from "./schema";

export const createSale = protectedActionClient
  .schema(createSaleSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    const totalAmountInCents = data.traysSold * data.pricePerTrayInCents;
    const isCrediary = data.paymentMethod === "crediary";

    // Gera número sequencial de nota fiscal por usuário
    const lastSale = await db.query.salesTable.findFirst({
      where: eq(salesTable.createdBy, ctx.user.id),
      orderBy: (table, { desc }) => [desc(table.invoiceNumber)],
    });

    const invoiceNumber = (lastSale?.invoiceNumber ?? 0) + 1;

    const saleDate = new Date(data.date + "T00:00:00");

    // Venda, baixa no estoque e saldo bancário: tudo ou nada
    await db.transaction(async (tx) => {
      const [sale] = await tx
        .insert(salesTable)
        .values({
          invoiceNumber,
          date: saleDate,
          traysSold: data.traysSold,
          pricePerTrayInCents: data.pricePerTrayInCents,
          totalAmountInCents,
          paymentMethod: data.paymentMethod,
          status: isCrediary ? "pending" : "paid",
          notes: data.notes,
          customerId: data.customerId,
          bankAccountId: data.bankAccountId,
          createdBy: ctx.user.id,
        })
        .returning({ id: salesTable.id });

      // Baixa das bandejas de ovos vendidas no estoque global
      const eggTrayItemId = await ensureEggTrayItem(tx);
      await tx.insert(stockMovementsTable).values({
        itemId: eggTrayItemId,
        date: saleDate,
        quantity: -data.traysSold,
        unitCostInCents: data.pricePerTrayInCents,
        source: "sale",
        saleId: sale.id,
        createdBy: ctx.user.id,
      });

      // Atualiza saldo da conta bancária apenas para pagamentos imediatos
      if (!isCrediary && data.bankAccountId) {
        await tx
          .update(bankAccountsTable)
          .set({
            currentBalanceInCents: sql`${bankAccountsTable.currentBalanceInCents} + ${totalAmountInCents}`,
          })
          .where(eq(bankAccountsTable.id, data.bankAccountId));
      }

      await assertNonNegativeStock(tx, [eggTrayItemId]);
    });

    revalidatePath("/sales");
    revalidatePath("/stock");
    revalidatePath("/bank-accounts");
    revalidatePath("/customers-credit");
  });
