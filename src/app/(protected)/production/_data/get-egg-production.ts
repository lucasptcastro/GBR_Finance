import { and, asc, desc, eq, gte, lte, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  birdBatchesTable,
  deadBirdsByWarehouseTable,
  eggProductionTable,
  productionItemUsageTable,
  stockItemsTable,
  warehousesTable,
} from "@/db/schema";
import { ensureEmptyTrayItem } from "@/lib/stock";

export type EggProductionDisplayRow = {
  id?: string;
  date: Date;
  traysProduced: number;
  eggsLeftover: number;
  crackedEggs: number;
  deadBirds: number;
  /** Consumo do dia por item do estoque: itemId -> quantidade */
  items: Record<string, number>;
  /** Aves mortas do dia por galpão: warehouseId -> quantidade */
  deadBirdsByWarehouse: Record<string, number>;
};

/** Item do estoque que vira coluna de consumo diário */
export type ProductionStockItem = {
  id: string;
  name: string;
  unit: string;
  category: "egg_tray" | "feed" | "packaging" | "other";
  /** Itens de sistema (ex.: "empty_trays") têm posição fixa na tabela */
  systemKey: string | null;
};

export type ProductionWarehouse = {
  id: string;
  name: string;
  /** Aves vivas hoje: aves dos lotes menos todas as mortes registradas */
  aliveBirds: number;
};

function toDate(value: Date | string): Date {
  if (typeof value === "string") {
    const [y, m, d] = value.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(
    value.getUTCFullYear(),
    value.getUTCMonth(),
    value.getUTCDate(),
  );
}

/** month = "YYYY-MM". Falls back to current month if omitted. */
export async function getEggProduction(month?: string) {
  const now = new Date();
  let targetYear: number;
  let targetMonth: number; // 0-indexed

  if (month) {
    const [y, m] = month.split("-").map(Number);
    targetYear = y;
    targetMonth = m - 1;
  } else {
    targetYear = now.getFullYear();
    targetMonth = now.getMonth();
  }

  // Limites do mês em UTC (mesma convenção das gravações)
  const monthStart = new Date(Date.UTC(targetYear, targetMonth, 1));
  const monthEnd = new Date(Date.UTC(targetYear, targetMonth + 1, 0));

  // Garante a coluna de bandejas vazias desde o primeiro acesso
  await ensureEmptyTrayItem(db);

  const [
    dbRecords,
    warehouseRows,
    birdsByWarehouse,
    deadByWarehouseAllTime,
    deadByWarehouseRows,
    stockItems,
    usageRows,
  ] = await Promise.all([
    db
      .select()
      .from(eggProductionTable)
      .where(
        and(
          gte(eggProductionTable.date, monthStart),
          lte(eggProductionTable.date, monthEnd),
        ),
      )
      .orderBy(desc(eggProductionTable.date)),
    db
      .select({ id: warehousesTable.id, name: warehousesTable.name })
      .from(warehousesTable)
      .orderBy(asc(warehousesTable.name)),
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
    db
      .select({
        date: deadBirdsByWarehouseTable.date,
        warehouseId: deadBirdsByWarehouseTable.warehouseId,
        quantity: deadBirdsByWarehouseTable.quantity,
      })
      .from(deadBirdsByWarehouseTable)
      .where(
        and(
          gte(deadBirdsByWarehouseTable.date, monthStart),
          lte(deadBirdsByWarehouseTable.date, monthEnd),
        ),
      ),
    db
      .select({
        id: stockItemsTable.id,
        name: stockItemsTable.name,
        unit: stockItemsTable.unit,
        category: stockItemsTable.category,
        systemKey: stockItemsTable.systemKey,
      })
      .from(stockItemsTable)
      .where(eq(stockItemsTable.usedInProduction, true))
      .orderBy(asc(stockItemsTable.name)),
    db
      .select({
        date: productionItemUsageTable.date,
        itemId: productionItemUsageTable.itemId,
        quantity: productionItemUsageTable.quantity,
      })
      .from(productionItemUsageTable)
      .where(
        and(
          gte(productionItemUsageTable.date, monthStart),
          lte(productionItemUsageTable.date, monthEnd),
        ),
      ),
  ]);

  const dateKey = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  // Aves mortas por galpão, indexadas pelo dia "YYYY-MM-DD"
  const deadByWarehouseByDate = new Map<string, Record<string, number>>();
  for (const r of deadByWarehouseRows) {
    const key = dateKey(toDate(r.date));
    const byWarehouse = deadByWarehouseByDate.get(key) ?? {};
    byWarehouse[r.warehouseId] = r.quantity;
    deadByWarehouseByDate.set(key, byWarehouse);
  }

  // Consumo de itens do estoque, indexado pelo dia "YYYY-MM-DD"
  const usageByDate = new Map<string, Record<string, number>>();
  for (const r of usageRows) {
    const key = dateKey(toDate(r.date));
    const byItem = usageByDate.get(key) ?? {};
    byItem[r.itemId] = r.quantity;
    usageByDate.set(key, byItem);
  }

  const birdsTotals = new Map(
    birdsByWarehouse.map((r) => [r.warehouseId, r.total]),
  );
  const deadTotals = new Map(
    deadByWarehouseAllTime.map((r) => [r.warehouseId, r.total]),
  );
  const warehouses: ProductionWarehouse[] = warehouseRows.map((w) => ({
    ...w,
    aliveBirds: (birdsTotals.get(w.id) ?? 0) - (deadTotals.get(w.id) ?? 0),
  }));

  // Index existing records for the target month by date key "YYYY-MM-DD"
  const recordsByDate = new Map<string, (typeof dbRecords)[0]>();
  for (const r of dbRecords) {
    const d = toDate(r.date);
    if (d.getMonth() === targetMonth && d.getFullYear() === targetYear) {
      const key = `${targetYear}-${String(targetMonth + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      recordsByDate.set(key, r);
    }
  }

  // Generate a row for every day of the target month
  const daysInMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
  const targetMonthRows: EggProductionDisplayRow[] = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const key = `${targetYear}-${String(targetMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const existing = recordsByDate.get(key);

    if (existing) {
      targetMonthRows.push({
        id: existing.id,
        date: toDate(existing.date),
        traysProduced: existing.traysProduced,
        eggsLeftover: existing.eggsLeftover,
        crackedEggs: existing.crackedEggs,
        deadBirds: existing.deadBirds,
        items: usageByDate.get(key) ?? {},
        deadBirdsByWarehouse: deadByWarehouseByDate.get(key) ?? {},
      });
    } else {
      targetMonthRows.push({
        date: new Date(targetYear, targetMonth, day),
        traysProduced: 0,
        eggsLeftover: 0,
        crackedEggs: 0,
        deadBirds: 0,
        // Consumo pode existir sem registro de produção no dia
        items: usageByDate.get(key) ?? {},
        deadBirdsByWarehouse: deadByWarehouseByDate.get(key) ?? {},
      });
    }
  }

  // Sort descending (most recent day first)
  targetMonthRows.sort((a, b) => b.date.getTime() - a.date.getTime());

  // Summary: only real (persisted) records of the target month
  const realRows = targetMonthRows.filter((r) => r.id);

  const totalTraysThisMonth = realRows.reduce(
    (sum, r) => sum + r.traysProduced,
    0,
  );
  const totalEggsLeftoverThisMonth = realRows.reduce(
    (sum, r) => sum + r.eggsLeftover,
    0,
  );
  const totalCrackedEggsThisMonth = realRows.reduce(
    (sum, r) => sum + r.crackedEggs,
    0,
  );
  // Rações usadas = soma dos itens de categoria ração no mês
  const feedItemIds = new Set(
    stockItems.filter((i) => i.category === "feed").map((i) => i.id),
  );
  const totalFeedUsedThisMonth = usageRows.reduce(
    (sum, r) => (feedItemIds.has(r.itemId) ? sum + r.quantity : sum),
    0,
  );
  const totalDeadBirdsThisMonth = realRows.reduce(
    (sum, r) => sum + r.deadBirds,
    0,
  );

  // Aves vivas em todos os galpões
  const currentBirdsCount = warehouses.reduce((s, w) => s + w.aliveBirds, 0);

  return {
    records: targetMonthRows,
    totalTraysThisMonth,
    totalEggsLeftoverThisMonth,
    totalCrackedEggsThisMonth,
    totalFeedUsedThisMonth,
    totalDeadBirdsThisMonth,
    currentBirdsCount,
    warehouses,
    stockItems: stockItems as ProductionStockItem[],
  };
}
