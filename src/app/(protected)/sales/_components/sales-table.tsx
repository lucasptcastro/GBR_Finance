"use client";

import { DataTable } from "@/app/(protected)/_components/data-table";

import type { SaleWithRelations } from "../_data/get-sales";
import {
  salesColumns,
  salesFilterFields,
  type SalesTableMeta,
} from "./table-columns";

interface SalesTableProps {
  sales: SaleWithRelations[];
  bankAccounts: { id: string; name: string; color: string }[];
}

export function SalesTable({ sales, bankAccounts }: SalesTableProps) {
  const meta: SalesTableMeta = { bankAccounts };

  return (
    <DataTable
      columns={salesColumns}
      data={sales}
      meta={meta}
      filterFields={salesFilterFields}
    />
  );
}
