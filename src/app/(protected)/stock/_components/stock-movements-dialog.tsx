"use client";

import { Trash2 } from "lucide-react";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";

import { deleteStockMovement } from "@/actions/delete-stock-movement";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

import type { StockItemRow, StockMovementRow } from "../_data/get-stock";
import { formatCurrency, formatDate, SOURCE_LABELS } from "./stock-labels";

// Venda e produção são desfeitas na origem (venda ou Acompanhamento)
const DELETABLE_SOURCES = new Set(["initial", "purchase", "adjustment"]);

interface StockMovementsDialogProps {
  item: StockItemRow;
  movements: StockMovementRow[];
}

export function StockMovementsDialog({
  item,
  movements,
}: StockMovementsDialogProps) {
  const deleteAction = useAction(deleteStockMovement, {
    onSuccess: () => toast.success("Movimentação removida."),
    onError: ({ error }) =>
      toast.error(error.serverError ?? "Erro ao remover movimentação."),
  });

  return (
    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[760px]">
      <DialogHeader>
        <DialogTitle>Histórico: {item.name}</DialogTitle>
        <DialogDescription>
          Saldo atual de {item.quantity.toLocaleString("pt-BR")} {item.unit}.
          Vendas e produção são desfeitas na própria venda ou no Acompanhamento.
        </DialogDescription>
      </DialogHeader>

      <div className="overflow-hidden rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data</TableHead>
              <TableHead>Origem</TableHead>
              <TableHead className="text-right">Quantidade</TableHead>
              <TableHead className="text-right">Valor unit.</TableHead>
              <TableHead>Observação</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {movements.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-muted-foreground h-20 text-center"
                >
                  Nenhuma movimentação registrada.
                </TableCell>
              </TableRow>
            ) : (
              movements.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="tabular-nums">
                    {formatDate(m.date)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{SOURCE_LABELS[m.source]}</Badge>
                  </TableCell>
                  <TableCell
                    className={cn(
                      "text-right font-medium tabular-nums",
                      m.quantity < 0 ? "text-red-500" : "text-green-600",
                    )}
                  >
                    {m.quantity > 0 ? "+" : ""}
                    {m.quantity.toLocaleString("pt-BR")}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatCurrency(m.unitCostInCents)}
                  </TableCell>
                  <TableCell className="text-muted-foreground max-w-[220px] truncate text-sm">
                    {m.source === "sale" && m.saleInvoiceNumber !== null
                      ? `Venda NF #${m.saleInvoiceNumber}`
                      : (m.reason ?? "—")}
                  </TableCell>
                  <TableCell className="text-right">
                    {DELETABLE_SOURCES.has(m.source) && (
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={deleteAction.isPending}
                        onClick={() => deleteAction.execute({ id: m.id })}
                        aria-label="Remover movimentação"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </DialogContent>
  );
}
