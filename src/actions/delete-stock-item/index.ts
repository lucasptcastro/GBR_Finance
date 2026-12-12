"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { stockItemsTable } from "@/db/schema";
import { ActionError, protectedActionClient } from "@/lib/next-safe-action";

import { deleteStockItemSchema } from "./schema";

export const deleteStockItem = protectedActionClient
  .schema(deleteStockItemSchema)
  .action(async ({ parsedInput: data }) => {
    const item = await db.query.stockItemsTable.findFirst({
      where: eq(stockItemsTable.id, data.id),
    });
    if (!item) throw new ActionError("Item não encontrado.");
    if (item.systemKey) {
      throw new ActionError("Este item é do sistema e não pode ser excluído.");
    }

    // Cascade remove movimentos e consumos do item
    await db.delete(stockItemsTable).where(eq(stockItemsTable.id, data.id));

    revalidatePath("/stock");
    revalidatePath("/production");
    revalidatePath("/dashboard");
  });
