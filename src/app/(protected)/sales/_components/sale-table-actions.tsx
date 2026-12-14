"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useAction } from "next-safe-action/hooks";

import { deleteSale } from "@/actions/delete-sale";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  DotsThreeIcon,
  ReceiptIcon,
  TrashIcon,
  CurrencyDollarIcon,
} from "@phosphor-icons/react";

import type { SaleWithRelations } from "../_data/get-sales";
import { AddSalePaymentDialog } from "./add-sale-payment-dialog";

interface SaleTableActionsProps {
  sale: SaleWithRelations;
  bankAccounts: { id: string; name: string; color: string }[];
}

export function SaleTableActions({
  sale,
  bankAccounts,
}: SaleTableActionsProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);

  const paidAmount = sale.payments.reduce((sum, p) => sum + p.amountInCents, 0);
  const canAddPayment =
    sale.paymentMethod === "crediary" && sale.status !== "paid";

  const { execute: executeDelete, isPending: isDeleting } = useAction(
    deleteSale,
    {
      onSuccess: () => toast.success("Venda excluída"),
      onError: ({ error }) =>
        toast.error(error.serverError ?? "Erro ao excluir"),
    },
  );

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Ações da venda">
            <DotsThreeIcon size={18} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <a
              href={`/api/sales/${sale.id}/invoice`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ReceiptIcon className="mr-2" />
              Ver nota fiscal
            </a>
          </DropdownMenuItem>
          {canAddPayment && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setPaymentDialogOpen(true)}>
                <CurrencyDollarIcon className="mr-2" />
                Registrar pagamento
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive"
            onClick={() => setDeleteDialogOpen(true)}
          >
            <TrashIcon className="mr-2" />
            Excluir
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Excluir venda #{sale.invoiceNumber}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. Os efeitos na conta bancária e no
              estoque serão revertidos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => executeDelete({ saleId: sale.id })}
              disabled={isDeleting}
            >
              {isDeleting ? "Excluindo..." : "Excluir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {canAddPayment && (
        <AddSalePaymentDialog
          open={paymentDialogOpen}
          onOpenChange={setPaymentDialogOpen}
          saleId={sale.id}
          invoiceNumber={sale.invoiceNumber}
          totalAmountInCents={sale.totalAmountInCents}
          paidAmountInCents={paidAmount}
          bankAccounts={bankAccounts}
        />
      )}
    </>
  );
}
