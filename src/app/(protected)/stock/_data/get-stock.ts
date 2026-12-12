import { asc, desc, eq } from "drizzle-orm";

import { db } from "@/db";
import { salesTable, stockItemsTable, stockMovementsTable } from "@/db/schema";
import {
  EGG_TRAYS_SYSTEM_KEY,
  EMPTY_TRAYS_SYSTEM_KEY,
  ensureEggTrayItem,
  ensureEmptyTrayItem,
  getStockBalances,
} from "@/lib/stock";

export type StockItemCategory =
  (typeof stockItemsTable.$inferSelect)["category"];
export type StockMovementSource =
  (typeof stockMovementsTable.$inferSelect)["source"];

export type StockItemRow = {
  id: string;
  name: string;
  unit: string;
  category: StockItemCategory;
  usedInProduction: boolean;
  unitCostInCents: number | null;
  isSystem: boolean;
  /** Chave do item de sistema ("egg_trays", "empty_trays"); null nos demais */
  systemKey: string | null;
  quantity: number;
  /** quantidade × custo médio; null sem custo informado */
  totalValueInCents: number | null;
};

export type StockMovementRow = {
  id: string;
  itemId: string;
  date: Date;
  quantity: number;
  unitCostInCents: number | null;
  source: StockMovementSource;
  reason: string | null;
  saleInvoiceNumber: number | null;
};

// Posição dos itens de sistema; itens comuns vão depois (sort estável mantém o nome)
const SYSTEM_ORDER = [EGG_TRAYS_SYSTEM_KEY, EMPTY_TRAYS_SYSTEM_KEY];

function systemOrder(systemKey: string | null): number {
  const index = systemKey ? SYSTEM_ORDER.indexOf(systemKey) : -1;
  return index === -1 ? SYSTEM_ORDER.length : index;
}

export async function getStock() {
  // Garante que os itens de sistema (bandejas de ovos e vazias) aparecem desde o primeiro acesso
  await ensureEggTrayItem(db);
  await ensureEmptyTrayItem(db);

  const [items, balances, movements] = await Promise.all([
    db.select().from(stockItemsTable).orderBy(asc(stockItemsTable.name)),
    getStockBalances(db),
    db
      .select({
        id: stockMovementsTable.id,
        itemId: stockMovementsTable.itemId,
        date: stockMovementsTable.date,
        quantity: stockMovementsTable.quantity,
        unitCostInCents: stockMovementsTable.unitCostInCents,
        source: stockMovementsTable.source,
        reason: stockMovementsTable.reason,
        saleInvoiceNumber: salesTable.invoiceNumber,
      })
      .from(stockMovementsTable)
      .leftJoin(salesTable, eq(salesTable.id, stockMovementsTable.saleId))
      .orderBy(
        desc(stockMovementsTable.date),
        desc(stockMovementsTable.createdAt),
      ),
  ]);

  const rows: StockItemRow[] = items
    .map((item) => {
      const quantity = balances.get(item.id) ?? 0;
      return {
        id: item.id,
        name: item.name,
        unit: item.unit,
        category: item.category,
        usedInProduction: item.usedInProduction,
        unitCostInCents: item.unitCostInCents,
        isSystem: item.systemKey !== null,
        systemKey: item.systemKey,
        quantity,
        totalValueInCents:
          item.unitCostInCents !== null
            ? quantity * item.unitCostInCents
            : null,
      };
    })
    // Itens fixos no topo: Bandeja de ovos, Bandeja vazia; depois os demais por nome
    .sort((a, b) => systemOrder(a.systemKey) - systemOrder(b.systemKey));

  const movementsByItem = new Map<string, StockMovementRow[]>();
  for (const m of movements) {
    const list = movementsByItem.get(m.itemId) ?? [];
    list.push(m);
    movementsByItem.set(m.itemId, list);
  }

  const eggTrays =
    rows.find((r) => r.systemKey === EGG_TRAYS_SYSTEM_KEY)?.quantity ?? 0;
  const totalValueInCents = rows.reduce(
    (sum, r) =>
      r.category === "egg_tray" ? sum : sum + (r.totalValueInCents ?? 0),
    0,
  );

  return {
    items: rows,
    movementsByItem: Object.fromEntries(movementsByItem) as Record<
      string,
      StockMovementRow[]
    >,
    summary: {
      eggTrays,
      itemsCount: rows.length,
      totalValueInCents,
    },
  };
}
