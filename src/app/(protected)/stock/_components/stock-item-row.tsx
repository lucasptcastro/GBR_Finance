"use client";

import {
  History,
  MinusCircle,
  MoreHorizontal,
  Pencil,
  PlusCircle,
  Trash2,
} from "lucide-react";
import { useAction } from "next-safe-action/hooks";
import { useState } from "react";
import { toast } from "sonner";

import { deleteStockItem } from "@/actions/delete-stock-item";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TableCell, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

import type { StockItemRow, StockMovementRow } from "../_data/get-stock";
import { CATEGORY_LABELS, formatCurrency } from "./stock-labels";
import {
  StockMovementDialog,
  type StockMovementMode,
} from "./stock-movement-dialog";
import { StockMovementsDialog } from "./stock-movements-dialog";
import { UpsertStockItemDialog } from "./upsert-stock-item-dialog";

interface StockItemRowProps {
  item: StockItemRow;
  movements: StockMovementRow[];
}

export function StockItemTableRow({ item, movements }: StockItemRowProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [movementMode, setMovementMode] = useState<StockMovementMode | null>(
    null,
  );

  const deleteAction = useAction(deleteStockItem, {
    onSuccess: () => toast.success("Item removido."),
    onError: ({ error }) =>
      toast.error(error.serverError ?? "Erro ao remover item."),
  });

  return (
    <>
      <TableRow>
        <TableCell className="font-medium">
          <div className="flex items-center gap-2">
            {item.name}
            {item.usedInProduction && (
              <Badge variant="secondary">Produção</Badge>
            )}
          </div>
        </TableCell>
        <TableCell>{CATEGORY_LABELS[item.category]}</TableCell>
        <TableCell>{item.unit}</TableCell>
        <TableCell
          className={cn(
            "text-right font-semibold tabular-nums",
            item.quantity < 0 && "text-red-500",
          )}
        >
          {item.quantity.toLocaleString("pt-BR")}
        </TableCell>
        <TableCell className="text-right tabular-nums">
          {formatCurrency(item.unitCostInCents)}
        </TableCell>
        <TableCell className="text-right tabular-nums">
          {formatCurrency(item.totalValueInCents)}
        </TableCell>
        <TableCell className="text-right">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setMovementMode("entry")}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Entrada
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setMovementMode("adjustment")}>
                <MinusCircle className="mr-2 h-4 w-4" />
                Ajuste
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setHistoryOpen(true)}>
                <History className="mr-2 h-4 w-4" />
                Histórico
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setEditOpen(true)}>
                <Pencil className="mr-2 h-4 w-4" />
                Editar
              </DropdownMenuItem>
              {!item.isSystem && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onClick={() => setDeleteOpen(true)}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Remover
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </TableCell>
      </TableRow>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <UpsertStockItemDialog
          isOpen={editOpen}
          setIsOpen={setEditOpen}
          item={item}
        />
      </Dialog>

      <Dialog
        open={movementMode !== null}
        onOpenChange={(open) => {
          if (!open) setMovementMode(null);
        }}
      >
        {movementMode && (
          <StockMovementDialog
            isOpen={movementMode !== null}
            setIsOpen={(open) => {
              if (!open) setMovementMode(null);
            }}
            item={item}
            mode={movementMode}
          />
        )}
      </Dialog>

      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <StockMovementsDialog item={item} movements={movements} />
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover item?</AlertDialogTitle>
            <AlertDialogDescription>
              O item <strong>{item.name}</strong>, seu histórico e os consumos
              lançados no Acompanhamento serão removidos permanentemente. Esta
              ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteAction.execute({ id: item.id })}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
