import { inArray, sql } from "drizzle-orm";

import { db } from "@/db";
import { stockItemsTable, stockMovementsTable } from "@/db/schema";
import { ActionError } from "@/lib/next-safe-action";
import {
  EGG_TRAYS_SYSTEM_KEY,
  EMPTY_TRAYS_SYSTEM_KEY,
} from "@/lib/stock-system-keys";

/** Transação do drizzle ou o próprio client: as funções aceitam ambos. */
export type DbOrTx =
  | typeof db
  | Parameters<Parameters<typeof db.transaction>[0]>[0];

export { EGG_TRAYS_SYSTEM_KEY, EMPTY_TRAYS_SYSTEM_KEY };

/** Converte "YYYY-MM-DD" em Date à meia-noite UTC (mesma convenção da produção). */
export function toUtcDate(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/**
 * Garante que um item de sistema existe e retorna o id.
 * Criado sob demanda para não depender de seed na migração.
 */
async function ensureSystemItem(
  tx: DbOrTx,
  item: typeof stockItemsTable.$inferInsert & { systemKey: string },
): Promise<string> {
  await tx
    .insert(stockItemsTable)
    .values(item)
    .onConflictDoNothing({ target: stockItemsTable.systemKey });

  const found = await tx.query.stockItemsTable.findFirst({
    where: (t, { eq }) => eq(t.systemKey, item.systemKey),
    columns: { id: true },
  });

  if (!found) throw new Error(`Item de sistema "${item.name}" não encontrado.`);
  return found.id;
}

/** Item "Bandeja de ovos": bandejas produzidas, que saem pela venda. */
export function ensureEggTrayItem(tx: DbOrTx): Promise<string> {
  return ensureSystemItem(tx, {
    name: "Bandeja de ovos",
    unit: "bandeja",
    category: "egg_tray",
    usedInProduction: false,
    systemKey: EGG_TRAYS_SYSTEM_KEY,
  });
}

/** Item "Bandeja vazia": consumo diário na produção, sai do estoque. */
export function ensureEmptyTrayItem(tx: DbOrTx): Promise<string> {
  return ensureSystemItem(tx, {
    name: "Bandeja vazia",
    unit: "bandeja",
    category: "packaging",
    usedInProduction: true,
    systemKey: EMPTY_TRAYS_SYSTEM_KEY,
  });
}

/** Saldo atual (soma dos movimentos) por item. Itens sem movimento ficam fora. */
export async function getStockBalances(
  tx: DbOrTx,
  itemIds?: string[],
): Promise<Map<string, number>> {
  if (itemIds && itemIds.length === 0) return new Map();

  const rows = await tx
    .select({
      itemId: stockMovementsTable.itemId,
      balance: sql<number>`coalesce(sum(${stockMovementsTable.quantity}), 0)::int`,
    })
    .from(stockMovementsTable)
    .where(itemIds ? inArray(stockMovementsTable.itemId, itemIds) : undefined)
    .groupBy(stockMovementsTable.itemId);

  return new Map(rows.map((r) => [r.itemId, Number(r.balance)]));
}

/**
 * Lança erro se algum dos itens ficou com saldo negativo. Chame dentro da
 * transação, depois de gravar: o erro desfaz tudo.
 */
export async function assertNonNegativeStock(
  tx: DbOrTx,
  itemIds: string[],
): Promise<void> {
  const unique = [...new Set(itemIds)];
  if (unique.length === 0) return;

  const balances = await getStockBalances(tx, unique);
  const negative = unique.filter((id) => (balances.get(id) ?? 0) < 0);
  if (negative.length === 0) return;

  const items = await tx
    .select({ id: stockItemsTable.id, name: stockItemsTable.name })
    .from(stockItemsTable)
    .where(inArray(stockItemsTable.id, negative));

  const details = items
    .map(
      (i) =>
        `${i.name} (saldo ficaria ${(balances.get(i.id) ?? 0).toLocaleString("pt-BR")})`,
    )
    .join(", ");

  throw new ActionError(`Estoque insuficiente: ${details}.`);
}

/** Custo médio ponderado depois de uma entrada. */
export function weightedAverageCost(params: {
  currentBalance: number;
  currentCostInCents: number | null;
  entryQuantity: number;
  entryCostInCents: number;
}): number {
  const {
    currentBalance,
    currentCostInCents,
    entryQuantity,
    entryCostInCents,
  } = params;

  // Sem saldo positivo ou sem custo anterior, vale o custo da entrada
  if (currentBalance <= 0 || currentCostInCents === null) {
    return entryCostInCents;
  }

  const total =
    currentBalance * currentCostInCents + entryQuantity * entryCostInCents;
  return Math.round(total / (currentBalance + entryQuantity));
}
