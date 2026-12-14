"use client";

import { useMemo, useState } from "react";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import type { CreditSale } from "../_data/get-customers-credit";
import { groupCreditByCustomer } from "../_lib/group-credit-by-customer";
import { CustomerCreditRow } from "./customer-credit-row";

const STATUS_ALL = "all";

const STATUS_OPTIONS = [
  { value: STATUS_ALL, label: "Todos os status" },
  { value: "pending", label: "Aguardando" },
  { value: "partially_paid", label: "Parcial" },
];

/** Minúsculas e sem acento: "joão" encontra "João" e "Joao". */
const normalize = (value: string) =>
  value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

interface CustomersCreditTableProps {
  sales: CreditSale[];
  bankAccounts: { id: string; name: string; color: string }[];
}

export function CustomersCreditTable({
  sales,
  bankAccounts,
}: CustomersCreditTableProps) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(STATUS_ALL);

  const customers = useMemo(() => {
    const term = normalize(search);

    // Nome do cliente traz todas as vendas dele; número da NF traz só a venda
    const filtered = sales.filter(
      (sale) =>
        (status === STATUS_ALL || sale.status === status) &&
        (term === "" ||
          normalize(sale.customerName).includes(term) ||
          String(sale.invoiceNumber).includes(term)),
    );

    return groupCreditByCustomer(filtered);
  }, [sales, search, status]);

  if (sales.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <p className="text-muted-foreground text-sm">
          Nenhum cliente com crediário em aberto no período.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger
            className="w-full bg-white sm:w-48"
            aria-label="Filtrar por status"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            {STATUS_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Input
          placeholder="Procurar cliente ou NF..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="bg-white sm:max-w-sm"
          aria-label="Procurar cliente ou nota fiscal"
        />
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Cliente</TableHead>
              <TableHead className="text-center">Vendas</TableHead>
              <TableHead>Total em aberto</TableHead>
              <TableHead>Total pago</TableHead>
              <TableHead>Saldo devedor</TableHead>
              <TableHead className="w-32" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {customers.length > 0 ? (
              customers.map((customer) => (
                <CustomerCreditRow
                  key={customer.customerId}
                  customer={customer}
                  bankAccounts={bankAccounts}
                />
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-muted-foreground h-24 text-center text-sm"
                >
                  Nenhuma venda encontrada com esses filtros.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
