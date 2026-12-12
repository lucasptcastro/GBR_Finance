import { and, eq, gte, lte, sql } from "drizzle-orm";

import { db } from "@/db";
import { birdBatchesTable, deadBirdsByWarehouseTable } from "@/db/schema";

// Galpões mostram só as aves. Ração, bandejas e demais itens ficam no
// estoque global (/stock).
export interface WarehouseSummary {
  /** Aves vivas no fim do período: lotes que já entraram − mortes até lá */
  birdsAvailable: number;
  /** Aves dos lotes que entraram até o fim do período */
  totalBirdsRegistered: number;
  /** Mortes registradas no Acompanhamento dentro do período */
  deadBirdsInPeriod: number;
  /** Mortes acumuladas até o fim do período sobre o total cadastrado */
  mortalityPercentage: number;
}

function resolveDateRange(from?: string, to?: string) {
  const now = new Date();
  const defaultFrom = new Date(now.getFullYear(), now.getMonth(), 1);
  const defaultTo = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const fromDate = from ? new Date(from) : defaultFrom;
  const toDate = to ? new Date(to) : defaultTo;

  return {
    resolvedFrom: isNaN(fromDate.getTime()) ? defaultFrom : fromDate,
    resolvedTo: isNaN(toDate.getTime()) ? defaultTo : toDate,
  };
}

export async function getWarehouseSummaryByDateRange(
  warehouseId: string,
  from?: string,
  to?: string,
): Promise<WarehouseSummary> {
  const { resolvedFrom, resolvedTo } = resolveDateRange(from, to);

  // Saldo acumulado até o fim do período: lotes antigos continuam contando
  const [batchRows, deadBirdRows, [deadInPeriodRow]] = await Promise.all([
    db
      .select({ quantity: birdBatchesTable.quantity })
      .from(birdBatchesTable)
      .where(
        and(
          eq(birdBatchesTable.warehouseId, warehouseId),
          lte(birdBatchesTable.intakeDate, resolvedTo),
        ),
      ),
    db
      .select({ quantity: deadBirdsByWarehouseTable.quantity })
      .from(deadBirdsByWarehouseTable)
      .where(
        and(
          eq(deadBirdsByWarehouseTable.warehouseId, warehouseId),
          lte(deadBirdsByWarehouseTable.date, resolvedTo),
        ),
      ),
    db
      .select({
        total: sql<number>`coalesce(sum(${deadBirdsByWarehouseTable.quantity}), 0)::int`,
      })
      .from(deadBirdsByWarehouseTable)
      .where(
        and(
          eq(deadBirdsByWarehouseTable.warehouseId, warehouseId),
          gte(deadBirdsByWarehouseTable.date, resolvedFrom),
          lte(deadBirdsByWarehouseTable.date, resolvedTo),
        ),
      ),
  ]);

  const totalBirdsRegistered = batchRows.reduce(
    (sum, row) => sum + row.quantity,
    0,
  );
  const totalDeadBirds = deadBirdRows.reduce(
    (sum, row) => sum + row.quantity,
    0,
  );
  const deadBirdsInPeriod = Number(deadInPeriodRow?.total ?? 0);
  const birdsAvailable = totalBirdsRegistered - totalDeadBirds;
  const mortalityPercentage =
    totalBirdsRegistered > 0
      ? (totalDeadBirds / totalBirdsRegistered) * 100
      : 0;

  return {
    birdsAvailable,
    totalBirdsRegistered,
    deadBirdsInPeriod,
    mortalityPercentage,
  };
}
