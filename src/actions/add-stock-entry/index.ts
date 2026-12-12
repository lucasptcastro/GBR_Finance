"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { stockItemsTable, stockMovementsTable } from "@/db/schema";
import { ActionError, protectedActionClient } from "@/lib/next-safe-action";
import { getStockBalances, toUtcDate, weightedAverageCost } from "@/lib/stock";

import { addStockEntrySchema } from "./schema";

export const addStockEntry = protectedActionClient
  .schema(addStockEntrySchema)
  .action(async ({ parsedInput: data, ctx }) => {
    await db.transaction(async (tx) => {
      const item = await tx.query.stockItemsTable.findFirst({
        where: eq(stockItemsTable.id, data.itemId),
      });
      if (!item) throw new ActionError("Item não encontrado.");

      const balances = await getStockBalances(tx, [item.id]);

      const newCost = weightedAverageCost({
        currentBalance: balances.get(item.id) ?? 0,
        currentCostInCents: item.unitCostInCents,
        entryQuantity: data.quantity,
        entryCostInCents: data.unitCostInCents,
      });

      await tx.insert(stockMovementsTable).values({
        itemId: item.id,
        date: toUtcDate(data.date),
        quantity: data.quantity,
        unitCostInCents: data.unitCostInCents,
        source: "purchase",
        reason: data.reason || null,
        createdBy: ctx.user.id,
      });

      await tx
        .update(stockItemsTable)
        .set({ unitCostInCents: newCost, updatedAt: new Date() })
        .where(eq(stockItemsTable.id, item.id));
    });

    revalidatePath("/stock");
    revalidatePath("/sales");
  });
