import { and, eq, gte, lte, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  birdBatchesTable,
  deadBirdsByWarehouseTable,
  warehousesTable,
} from "@/db/schema";

export interface BirdsByWarehouse {
  warehouseId: string;
  warehouseName: string;
  /** Aves mortas no período */
  deadBirds: number;
  /** Aves vivas hoje: aves dos lotes menos todas as mortes registradas */
  aliveBirds: number;
}

const parseDate = (str: string | undefined): Date | undefined => {
  if (!str) return undefined;
  const d = new Date(str + "T00:00:00");
  return isNaN(d.getTime()) ? undefined : d;
};

export async function getBirdsByWarehouse(
  from?: string,
  to?: string,
): Promise<BirdsByWarehouse[]> {
  const fromDate = parseDate(from);
  const toDate = parseDate(to);

  const now = new Date();
  const defaultFrom = new Date(now.getFullYear(), now.getMonth(), 1);
  const defaultTo = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const resolvedFrom = fromDate ?? defaultFrom;
  const resolvedTo = toDate ?? defaultTo;

  const [deadInRange, birdsTotals, deadTotals] = await Promise.all([
    db
      .select({
        warehouseId: warehousesTable.id,
        warehouseName: warehousesTable.name,
        deadBirds: sql<number>`coalesce(sum(${deadBirdsByWarehouseTable.quantity}), 0)::int`,
      })
      .from(warehousesTable)
      .leftJoin(
        deadBirdsByWarehouseTable,
        and(
          eq(deadBirdsByWarehouseTable.warehouseId, warehousesTable.id),
          gte(deadBirdsByWarehouseTable.date, resolvedFrom),
          lte(deadBirdsByWarehouseTable.date, resolvedTo),
        ),
      )
      .groupBy(warehousesTable.id, warehousesTable.name)
      .orderBy(warehousesTable.name),
    db
      .select({
        warehouseId: birdBatchesTable.warehouseId,
        total: sql<number>`coalesce(sum(${birdBatchesTable.quantity}), 0)::int`,
      })
      .from(birdBatchesTable)
      .groupBy(birdBatchesTable.warehouseId),
    db
      .select({
        warehouseId: deadBirdsByWarehouseTable.warehouseId,
        total: sql<number>`coalesce(sum(${deadBirdsByWarehouseTable.quantity}), 0)::int`,
      })
      .from(deadBirdsByWarehouseTable)
      .groupBy(deadBirdsByWarehouseTable.warehouseId),
  ]);

  const birds = new Map(birdsTotals.map((r) => [r.warehouseId, r.total]));
  const dead = new Map(deadTotals.map((r) => [r.warehouseId, r.total]));

  return deadInRange.map((r) => ({
    warehouseId: r.warehouseId,
    warehouseName: r.warehouseName,
    deadBirds: r.deadBirds ?? 0,
    aliveBirds:
      (birds.get(r.warehouseId) ?? 0) - (dead.get(r.warehouseId) ?? 0),
  }));
}
