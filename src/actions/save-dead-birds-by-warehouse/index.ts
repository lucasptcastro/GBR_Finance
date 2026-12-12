"use server";

import { eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import {
  deadBirdsByWarehouseTable,
  eggProductionTable,
  warehousesTable,
} from "@/db/schema";
import { protectedActionClient } from "@/lib/next-safe-action";

import { saveDeadBirdsByWarehouseSchema } from "./schema";

// Converte "YYYY-MM-DD" em Date à meia-noite UTC (a leitura usa getUTC*)
function toUtcDate(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export const saveDeadBirdsByWarehouse = protectedActionClient
  .schema(saveDeadBirdsByWarehouseSchema)
  .action(async ({ parsedInput: data }) => {
    const date = toUtcDate(data.date);
    const warehouseIds = [...new Set(data.entries.map((e) => e.warehouseId))];

    if (warehouseIds.length !== data.entries.length) {
      throw new Error("Galpão informado mais de uma vez.");
    }

    // Tudo ou nada: divisão por galpão e total do dia são gravados juntos
    await db.transaction(async (tx) => {
      if (warehouseIds.length > 0) {
        const warehouses = await tx
          .select({ id: warehousesTable.id })
          .from(warehousesTable)
          .where(inArray(warehousesTable.id, warehouseIds));

        if (warehouses.length !== warehouseIds.length) {
          throw new Error("Galpão não encontrado.");
        }
      }

      // Recria a divisão do dia a partir do que veio na sheet
      await tx
        .delete(deadBirdsByWarehouseTable)
        .where(eq(deadBirdsByWarehouseTable.date, date));

      const rows = data.entries
        .filter((e) => e.quantity > 0)
        .map((e) => ({
          date,
          warehouseId: e.warehouseId,
          quantity: e.quantity,
        }));

      if (rows.length > 0) {
        await tx.insert(deadBirdsByWarehouseTable).values(rows);
      }

      const total = rows.reduce((sum, r) => sum + r.quantity, 0);

      // Total do dia em egg_production: cria o dia se não existir
      await tx
        .insert(eggProductionTable)
        .values({ date, deadBirds: total })
        .onConflictDoUpdate({
          target: eggProductionTable.date,
          set: { deadBirds: total, updatedAt: new Date() },
        });
    });

    revalidatePath("/production");
    revalidatePath("/warehouses");
    revalidatePath("/dashboard");
  });
