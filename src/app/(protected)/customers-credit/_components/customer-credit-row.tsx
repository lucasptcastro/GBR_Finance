"use client";

import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import {
  CaretDownIcon,
  CaretRightIcon,
  CurrencyDollarIcon,
} from "@phosphor-icons/react";

import { AddSalePaymentDialog } from "../../sales/_components/add-sale-payment-dialog";
import {
  formatCurrency,
  formatDate,
} from "../../sales/_components/sale-labels";
import type { CustomerCreditSummary } from "../_lib/group-credit-by-customer";

const STATUS_LABELS: Record<string, string> = {
  pending: "Aguardando",
  partially_paid: "Parcial",
};

const STATUS_VARIANTS: Record<string, "destructive" | "secondary"> = {
  pending: "destructive",
  partially_paid: "secondary",
};

interface CustomerCreditRowProps {
  customer: CustomerCreditSummary;
  bankAccounts: { id: string; name: string; color: string }[];
}

export function CustomerCreditRow({
  customer,
  bankAccounts,
}: CustomerCreditRowProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedSale, setSelectedSale] = useState<
    (typeof customer.pendingSales)[0] | null
  >(null);

  return (
    <>
      {/* Sem Collapsible: com asChild num Fragment o Radix passava data-state ao Fragment */}
      <TableRow
        className="hover:bg-muted/50 cursor-pointer"
        onClick={() => setIsOpen((open) => !open)}
      >
        <TableCell>
          <button
            type="button"
            className="flex items-center gap-2"
            aria-expanded={isOpen}
          >
            {isOpen ? (
              <CaretDownIcon size={16} />
            ) : (
              <CaretRightIcon size={16} />
            )}
            <span className="font-medium">{customer.customerName}</span>
          </button>
        </TableCell>
        <TableCell className="text-center">{customer.salesCount}</TableCell>
        <TableCell>{formatCurrency(customer.totalOwedInCents)}</TableCell>
        <TableCell>{formatCurrency(customer.totalPaidInCents)}</TableCell>
        <TableCell className="text-destructive font-semibold">
          {formatCurrency(customer.remainingInCents)}
        </TableCell>
        <TableCell />
      </TableRow>

      {isOpen &&
        customer.pendingSales.map((sale) => (
          <TableRow key={sale.id} className="bg-muted/20 text-sm">
            <TableCell className="pl-10">
              NF #{sale.invoiceNumber} — {formatDate(sale.date)} —{" "}
              {sale.traysSold} bandejas
            </TableCell>
            <TableCell />
            <TableCell>{formatCurrency(sale.totalAmountInCents)}</TableCell>
            <TableCell>{formatCurrency(sale.paidAmountInCents)}</TableCell>
            <TableCell className="text-destructive font-medium">
              {formatCurrency(sale.totalAmountInCents - sale.paidAmountInCents)}
            </TableCell>
            <TableCell>
              <div className="flex items-center gap-2">
                <Badge variant={STATUS_VARIANTS[sale.status]}>
                  {STATUS_LABELS[sale.status]}
                </Badge>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelectedSale(sale)}
                >
                  <CurrencyDollarIcon />
                  Pagar
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}

      {selectedSale && (
        <AddSalePaymentDialog
          open={!!selectedSale}
          onOpenChange={(open) => {
            if (!open) setSelectedSale(null);
          }}
          saleId={selectedSale.id}
          invoiceNumber={selectedSale.invoiceNumber}
          totalAmountInCents={selectedSale.totalAmountInCents}
          paidAmountInCents={selectedSale.paidAmountInCents}
          bankAccounts={bankAccounts}
        />
      )}
    </>
  );
}
