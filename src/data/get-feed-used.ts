import { and, eq, gte, lt, lte, sql } from "drizzle-orm";

import { db } from "@/db";
import { productionItemUsageTable, stockItemsTable } from "@/db/schema";

// "Rações usadas" = consumo lançado no Acompanhamento dos itens de categoria ração

/** Total de ração usada no intervalo (datas inclusivas). */
export async function getFeedUsedInRange(from: Date, to: Date) {
  const [row] = await db
    .select({
      total: sql<number>`coalesce(sum(${productionItemUsageTable.quantity}), 0)::int`,
    })
    .from(productionItemUsageTable)
    .innerJoin(
      stockItemsTable,
      eq(stockItemsTable.id, productionItemUsageTable.itemId),
    )
    .where(
      and(
        eq(stockItemsTable.category, "feed"),
        gte(productionItemUsageTable.date, from),
        lte(productionItemUsageTable.date, to),
      ),
    );

  return Number(row?.total ?? 0);
}

/** Ração usada por mês do ano: mês "1".."12" -> quantidade. */
export async function getFeedUsedByMonth(
  year: number,
): Promise<Map<string, number>> {
  const startDate = new Date(year, 0, 1);
  const endDate = new Date(year + 1, 0, 1);
  const monthExpr = sql<string>`to_char(${productionItemUsageTable.date}, 'MM')`;

  const rows = await db
    .select({
      month: monthExpr,
      total: sql<number>`coalesce(sum(${productionItemUsageTable.quantity}), 0)::int`,
    })
    .from(productionItemUsageTable)
    .innerJoin(
      stockItemsTable,
      eq(stockItemsTable.id, productionItemUsageTable.itemId),
    )
    .where(
      and(
        eq(stockItemsTable.category, "feed"),
        gte(productionItemUsageTable.date, startDate),
        lt(productionItemUsageTable.date, endDate),
      ),
    )
    .groupBy(monthExpr);

  return new Map(rows.map((r) => [String(Number(r.month)), Number(r.total)]));
}
