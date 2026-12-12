import dayjs from "dayjs";
import { sql } from "drizzle-orm";

import { db } from "@/db";
import { deadBirdsByWarehouseTable } from "@/db/schema";

export type BirdBatchWithAge = {
  id: string;
  name: string;
  quantity: number;
  intakeDate: Date;
  ageAtIntakeMonths: number;
  currentAgeMonths: number;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date | null;
};

export type WarehouseWithBatches = {
  id: string;
  name: string;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date | null;
  batches: BirdBatchWithAge[];
  /** Mortes registradas no Acompanhamento para este galpão (todas as datas) */
  deadBirds: number;
  /** Aves dos lotes menos as mortes */
  aliveBirds: number;
};

export async function getWarehouses(): Promise<WarehouseWithBatches[]> {
  const [warehouses, deadRows] = await Promise.all([
    db.query.warehousesTable.findMany({
      with: {
        batches: true,
      },
      orderBy: (table, { asc }) => [asc(table.createdAt)],
    }),
    db
      .select({
        warehouseId: deadBirdsByWarehouseTable.warehouseId,
        total: sql<number>`coalesce(sum(${deadBirdsByWarehouseTable.quantity}), 0)::int`,
      })
      .from(deadBirdsByWarehouseTable)
      .groupBy(deadBirdsByWarehouseTable.warehouseId),
  ]);

  const deadByWarehouse = new Map(
    deadRows.map((r) => [r.warehouseId, Number(r.total)]),
  );

  const today = dayjs();

  return warehouses.map((warehouse) => {
    const deadBirds = deadByWarehouse.get(warehouse.id) ?? 0;
    const registered = warehouse.batches.reduce((s, b) => s + b.quantity, 0);
    return {
      ...warehouse,
      deadBirds,
      aliveBirds: registered - deadBirds,
      batches: warehouse.batches.map((batch) => ({
        ...batch,
        currentAgeMonths:
          batch.ageAtIntakeMonths +
          today.diff(dayjs(batch.intakeDate), "month"),
      })),
    };
  });
}
