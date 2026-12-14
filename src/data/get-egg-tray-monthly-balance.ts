import { and, eq, gte, lt, sql } from "drizzle-orm";

import { db } from "@/db";
import { stockMovementsTable } from "@/db/schema";
import { ensureEggTrayItem } from "@/lib/stock";

// Bandejas de ovos mês a mês. O saldo é contínuo (soma de stock_movements):
// a sobra de um mês é o saldo de abertura do mês seguinte, sem fechamento manual.

export type EggTrayMonthBalance = {
  /** 1..12 */
  month: number;
  /** Sobra do mês anterior (saldo no primeiro dia do mês) */
  opening: number;
  /** Bandejas produzidas (movimentos do Acompanhamento) */
  produced: number;
  /** Bandejas vendidas, em valor positivo */
  sold: number;
  /** Saldo inicial, entradas e ajustes manuais, com sinal */
  adjustments: number;
  /** opening + produced + adjustments */
  available: number;
  /** Sobra para o próximo mês: available - sold */
  closing: number;
};

export async function getEggTrayMonthlyBalance(
  year: number,
): Promise<EggTrayMonthBalance[]> {
  const eggTrayItemId = await ensureEggTrayItem(db);

  // Limites do ano em UTC (mesma convenção das gravações)
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const nextYearStart = new Date(Date.UTC(year + 1, 0, 1));

  const monthExpr = sql<number>`extract(month from ${stockMovementsTable.date})::int`;

  const [[openingRow], rows] = await Promise.all([
    db
      .select({
        total: sql<number>`coalesce(sum(${stockMovementsTable.quantity}), 0)::int`,
      })
      .from(stockMovementsTable)
      .where(
        and(
          eq(stockMovementsTable.itemId, eggTrayItemId),
          lt(stockMovementsTable.date, yearStart),
        ),
      ),
    db
      .select({
        month: monthExpr,
        source: stockMovementsTable.source,
        total: sql<number>`coalesce(sum(${stockMovementsTable.quantity}), 0)::int`,
      })
      .from(stockMovementsTable)
      .where(
        and(
          eq(stockMovementsTable.itemId, eggTrayItemId),
          gte(stockMovementsTable.date, yearStart),
          lt(stockMovementsTable.date, nextYearStart),
        ),
      )
      .groupBy(monthExpr, stockMovementsTable.source),
  ]);

  const byMonth = new Map<
    number,
    { produced: number; sold: number; adjustments: number }
  >();
  for (const row of rows) {
    const month = Number(row.month);
    const total = Number(row.total);
    const entry = byMonth.get(month) ?? {
      produced: 0,
      sold: 0,
      adjustments: 0,
    };
    if (row.source === "production") entry.produced += total;
    else if (row.source === "sale") entry.sold += -total;
    else entry.adjustments += total;
    byMonth.set(month, entry);
  }

  // Saldo acumulado: a sobra de cada mês abre o mês seguinte
  let balance = Number(openingRow?.total ?? 0);
  const result: EggTrayMonthBalance[] = [];

  for (let month = 1; month <= 12; month++) {
    const { produced, sold, adjustments } = byMonth.get(month) ?? {
      produced: 0,
      sold: 0,
      adjustments: 0,
    };
    const opening = balance;
    const available = opening + produced + adjustments;
    const closing = available - sold;

    result.push({
      month,
      opening,
      produced,
      sold,
      adjustments,
      available,
      closing,
    });
    balance = closing;
  }

  return result;
}
