"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { stockItemsTable, stockMovementsTable } from "@/db/schema";
import { ActionError, protectedActionClient } from "@/lib/next-safe-action";
import { toUtcDate } from "@/lib/stock";

import { upsertStockItemSchema } from "./schema";

export const upsertStockItem = protectedActionClient
  .schema(upsertStockItemSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    if (data.id) {
      const existing = await db.query.stockItemsTable.findFirst({
        where: eq(stockItemsTable.id, data.id),
      });
      if (!existing) throw new ActionError("Item não encontrado.");

      // O item de bandejas de ovos só pode ter o nome alterado
      const isSystem = existing.systemKey !== null;

      await db
        .update(stockItemsTable)
        .set({
          name: data.name,
          ...(isSystem
            ? {}
            : {
                unit: data.unit,
                category: data.category,
                usedInProduction: data.usedInProduction,
              }),
          ...(data.unitCostInCents !== undefined
            ? { unitCostInCents: data.unitCostInCents }
            : {}),
          updatedAt: new Date(),
        })
        .where(eq(stockItemsTable.id, data.id));
    } else {
      await db.transaction(async (tx) => {
        const [item] = await tx
          .insert(stockItemsTable)
          .values({
            name: data.name,
            unit: data.unit,
            category: data.category,
            usedInProduction: data.usedInProduction,
            unitCostInCents: data.unitCostInCents ?? null,
            createdBy: ctx.user.id,
          })
          .returning({ id: stockItemsTable.id });

        if (data.initialQuantity && data.initialQuantity > 0) {
          await tx.insert(stockMovementsTable).values({
            itemId: item.id,
            date: data.date ? toUtcDate(data.date) : new Date(),
            quantity: data.initialQuantity,
            unitCostInCents: data.unitCostInCents ?? null,
            source: "initial",
            reason: "Saldo inicial",
            createdBy: ctx.user.id,
          });
        }
      });
    }

    revalidatePath("/stock");
    revalidatePath("/production");
  });
