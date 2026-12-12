"use client";

import { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EMPTY_TRAYS_SYSTEM_KEY } from "@/lib/stock-system-keys";
import type {
  EggProductionDisplayRow,
  ProductionStockItem,
} from "../_data/get-egg-production";

function toLocalDate(value: Date | string): Date {
  if (value instanceof Date) return value;
  const parts = value.split("-").map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export type EggProductionRow = EggProductionDisplayRow;

const fixedColumns: ColumnDef<EggProductionRow>[] = [
  {
    id: "month",
    accessorFn: (row) => {
      const d = toLocalDate(row.date);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    },
    filterFn: (row, _columnId, filterValue) => {
      if (!filterValue) return true;
      const d = toLocalDate(row.original.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      return key === filterValue;
    },
    header: () => null,
    cell: () => null,
    enableHiding: true,
  },
  {
    id: "day",
    accessorFn: (row) => toLocalDate(row.date).getDate(),
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Dia
        <ArrowUpDown />
      </Button>
    ),
    cell: ({ row }) => (
      <span className="font-medium tabular-nums">
        {String(toLocalDate(row.original.date).getDate()).padStart(2, "0")}
      </span>
    ),
  },
  {
    id: "traysProduced",
    accessorKey: "traysProduced",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Bandejas Produzidas
        <ArrowUpDown />
      </Button>
    ),
    cell: ({ row }) => (
      <span>{row.original.traysProduced.toLocaleString("pt-BR")}</span>
    ),
  },
  {
    id: "eggsLeftover",
    accessorKey: "eggsLeftover",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Ovos Sobra
        <ArrowUpDown />
      </Button>
    ),
    cell: ({ row }) => (
      <span>{row.original.eggsLeftover.toLocaleString("pt-BR")}</span>
    ),
  },
  {
    id: "crackedEggs",
    accessorKey: "crackedEggs",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Ovos Trincados
        <ArrowUpDown />
      </Button>
    ),
    cell: ({ row }) => (
      <span>{row.original.crackedEggs.toLocaleString("pt-BR")}</span>
    ),
  },
];

const deadBirdsColumn: ColumnDef<EggProductionRow> = {
  id: "deadBirds",
  accessorKey: "deadBirds",
  header: ({ column }) => (
    <Button
      variant="ghost"
      onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
    >
      Aves Mortas
      <ArrowUpDown />
    </Button>
  ),
  cell: ({ row }) => (
    <span>{row.original.deadBirds.toLocaleString("pt-BR")}</span>
  ),
};

/** Uma coluna por item do estoque usado na produção */
function itemColumn(item: ProductionStockItem): ColumnDef<EggProductionRow> {
  return {
    id: `item:${item.id}`,
    accessorFn: (row) => row.items[item.id] ?? 0,
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        {item.systemKey === EMPTY_TRAYS_SYSTEM_KEY
          ? "Bandejas Vazias"
          : `${item.name} (${item.unit})`}
        <ArrowUpDown />
      </Button>
    ),
    cell: ({ row }) => (
      <span>{(row.original.items[item.id] ?? 0).toLocaleString("pt-BR")}</span>
    ),
  };
}

/** Separa o item de bandejas vazias, que fica ao lado de Bandejas Produzidas */
export function splitEmptyTrayItem(stockItems: ProductionStockItem[]) {
  return {
    emptyTrayItem: stockItems.find(
      (i) => i.systemKey === EMPTY_TRAYS_SYSTEM_KEY,
    ),
    otherItems: stockItems.filter(
      (i) => i.systemKey !== EMPTY_TRAYS_SYSTEM_KEY,
    ),
  };
}

// Ordem: Dia, Bandejas Produzidas, Bandejas Vazias, demais fixas, outros itens
// do estoque, Aves Mortas. production-table.tsx segue a mesma ordem.
export function buildProductionColumns(
  stockItems: ProductionStockItem[],
): ColumnDef<EggProductionRow>[] {
  const { emptyTrayItem, otherItems } = splitEmptyTrayItem(stockItems);
  // fixedColumns: [month, day, traysProduced, eggsLeftover, crackedEggs]
  return [
    ...fixedColumns.slice(0, 3),
    ...(emptyTrayItem ? [itemColumn(emptyTrayItem)] : []),
    ...fixedColumns.slice(3),
    ...otherItems.map(itemColumn),
    deadBirdsColumn,
  ];
}
