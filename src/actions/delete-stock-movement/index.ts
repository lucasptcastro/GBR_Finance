"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { stockMovementsTable } from "@/db/schema";
import { ActionError, protectedActionClient } from "@/lib/next-safe-action";
import { assertNonNegativeStock } from "@/lib/stock";

import { deleteStockMovementSchema } from "./schema";

// Movimentos de venda e produção são desfeitos pela origem
const DELETABLE_SOURCES = new Set(["initial", "purchase", "adjustment"]);

export const deleteStockMovement = protectedActionClient
  .schema(deleteStockMovementSchema)
  .action(async ({ parsedInput: data }) => {
    await db.transaction(async (tx) => {
      const movement = await tx.query.stockMovementsTable.findFirst({
        where: eq(stockMovementsTable.id, data.id),
      });
      if (!movement) throw new ActionError("Movimentação não encontrada.");
      if (!DELETABLE_SOURCES.has(movement.source)) {
        throw new ActionError(
          "Movimentações de venda ou produção são desfeitas na própria venda ou no Acompanhamento.",
        );
      }

      await tx
        .delete(stockMovementsTable)
        .where(eq(stockMovementsTable.id, data.id));

      await assertNonNegativeStock(tx, [movement.itemId]);
    });

    revalidatePath("/stock");
    revalidatePath("/sales");
  });
