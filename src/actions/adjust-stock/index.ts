"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { stockItemsTable, stockMovementsTable } from "@/db/schema";
import { ActionError, protectedActionClient } from "@/lib/next-safe-action";
import { assertNonNegativeStock, toUtcDate } from "@/lib/stock";

import { adjustStockSchema } from "./schema";

export const adjustStock = protectedActionClient
  .schema(adjustStockSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    await db.transaction(async (tx) => {
      const item = await tx.query.stockItemsTable.findFirst({
        where: eq(stockItemsTable.id, data.itemId),
      });
      if (!item) throw new ActionError("Item não encontrado.");

      await tx.insert(stockMovementsTable).values({
        itemId: item.id,
        date: toUtcDate(data.date),
        quantity: data.quantity,
        source: "adjustment",
        reason: data.reason,
        createdBy: ctx.user.id,
      });

      await assertNonNegativeStock(tx, [item.id]);
    });

    revalidatePath("/stock");
    revalidatePath("/sales");
  });
