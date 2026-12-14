"use client";

import { Column, ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown } from "lucide-react";

import type { DataTableFilterField } from "@/app/(protected)/_components/data-table-filter-types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import type { SaleWithRelations } from "../_data/get-sales";
import {
  formatCurrency,
  formatDate,
  SALE_PAYMENT_METHOD_LABELS,
  SALE_STATUS_LABELS,
  SALE_STATUS_VARIANTS,
} from "./sale-labels";
import { SaleTableActions } from "./sale-table-actions";

export type SalesTableMeta = {
  bankAccounts: { id: string; name: string; color: string }[];
};

function SortableHeader<TData>({
  column,
  label,
}: {
  column: Column<TData, unknown>;
  label: string;
}) {
  return (
    <Button
      variant="ghost"
      className="-ml-3"
      onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
    >
      {label}
      <ArrowUpDown />
    </Button>
  );
}

export const salesColumns: ColumnDef<SaleWithRelations>[] = [
  {
    id: "invoiceNumber",
    accessorKey: "invoiceNumber",
    // Coluna numérica: sem isto o filtro de texto viraria faixa numérica
    filterFn: "includesString",
    header: ({ column }) => <SortableHeader column={column} label="NF" />,
    cell: ({ row }) => (
      <span className="font-medium">#{row.original.invoiceNumber}</span>
    ),
  },
  {
    id: "date",
    accessorKey: "date",
    sortingFn: "datetime",
    header: ({ column }) => <SortableHeader column={column} label="Data" />,
    cell: ({ row }) => formatDate(row.original.date),
  },
  {
    id: "customer",
    accessorFn: (sale) => sale.customer?.name ?? "",
    header: ({ column }) => <SortableHeader column={column} label="Cliente" />,
    cell: ({ row }) => row.original.customer?.name ?? "—",
  },
  {
    id: "traysSold",
    accessorKey: "traysSold",
    header: ({ column }) => <SortableHeader column={column} label="Bandejas" />,
    cell: ({ row }) => (
      <span className="tabular-nums">{row.original.traysSold}</span>
    ),
  },
  {
    id: "pricePerTrayInCents",
    accessorKey: "pricePerTrayInCents",
    header: "Preço unit.",
    cell: ({ row }) => formatCurrency(row.original.pricePerTrayInCents),
  },
  {
    id: "totalAmountInCents",
    accessorKey: "totalAmountInCents",
    header: ({ column }) => <SortableHeader column={column} label="Total" />,
    cell: ({ row }) => (
      <span className="font-medium">
        {formatCurrency(row.original.totalAmountInCents)}
      </span>
    ),
  },
  {
    // Rótulo em português: busca global e exportação mostram "Pix", não "pix"
    id: "paymentMethod",
    accessorFn: (sale) =>
      SALE_PAYMENT_METHOD_LABELS[sale.paymentMethod] ?? sale.paymentMethod,
    filterFn: "equalsString",
    header: "Pagamento",
  },
  {
    // equalsString: "Pago" não pode casar com "Parcial" nem vice-versa
    id: "status",
    accessorFn: (sale) => SALE_STATUS_LABELS[sale.status] ?? sale.status,
    filterFn: "equalsString",
    header: "Status",
    cell: ({ row }) => (
      <Badge variant={SALE_STATUS_VARIANTS[row.original.status]}>
        {SALE_STATUS_LABELS[row.original.status]}
      </Badge>
    ),
  },
  {
    id: "actions",
    header: "",
    cell: ({ row, table }) => {
      const { bankAccounts } = table.options.meta as SalesTableMeta;
      return (
        <SaleTableActions sale={row.original} bankAccounts={bankAccounts} />
      );
    },
  },
];

export const salesFilterFields: DataTableFilterField[] = [
  {
    columnId: "invoiceNumber",
    label: "Nota fiscal",
    type: "text",
    placeholder: "Número…",
  },
  {
    columnId: "customer",
    label: "Cliente",
    type: "text",
    placeholder: "Contém…",
  },
  {
    columnId: "paymentMethod",
    label: "Forma de pagamento",
    type: "select",
    options: Object.values(SALE_PAYMENT_METHOD_LABELS).map((label) => ({
      value: label,
      label,
    })),
    allLabel: "Todas",
  },
  {
    columnId: "status",
    label: "Status",
    type: "select",
    options: Object.values(SALE_STATUS_LABELS).map((label) => ({
      value: label,
      label,
    })),
    allLabel: "Todos",
  },
];
