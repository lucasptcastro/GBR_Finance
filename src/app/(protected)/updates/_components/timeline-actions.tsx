"use client";

import { Loader2, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useAction } from "next-safe-action/hooks";
import { useState } from "react";
import { toast } from "sonner";

import { deleteSystemUpdate } from "@/actions/delete-system-update";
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
import { Dialog } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { systemUpdatesTable } from "@/db/schema";

import { UpsertSystemUpdateDialog } from "./upsert-system-update-dialog";

interface TimelineActionsProps {
  systemUpdate: typeof systemUpdatesTable.$inferSelect;
}

export function TimelineActions({ systemUpdate }: TimelineActionsProps) {
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [upsertDialogIsOpen, setUpsertDialogIsOpen] = useState(false);

  const deleteSystemUpdateAction = useAction(deleteSystemUpdate, {
    onSuccess: () => {
      toast.success("Atualização excluída com sucesso.");
      setIsDeleteDialogOpen(false);
    },
    onError: () => {
      toast.error("Erro ao excluir atualização.");
    },
  });

  const handleDeleteSystemUpdateClick = () => {
    deleteSystemUpdateAction.execute({ id: systemUpdate.id });
  };

  return (
    <>
      <Dialog open={upsertDialogIsOpen} onOpenChange={setUpsertDialogIsOpen}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setUpsertDialogIsOpen(true)}>
              <Pencil className="mr-2 h-4 w-4" />
              Editar
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => setIsDeleteDialogOpen(true)}
              className="text-destructive"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Excluir
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <UpsertSystemUpdateDialog
          isOpen={upsertDialogIsOpen}
          systemUpdate={systemUpdate}
          onSuccess={() => setUpsertDialogIsOpen(false)}
        />
      </Dialog>

      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir atualização</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza de que deseja excluir a atualização da versão{" "}
              {systemUpdate.version}? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                handleDeleteSystemUpdateClick();
              }}
              disabled={deleteSystemUpdateAction.isPending}
            >
              {deleteSystemUpdateAction.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Excluir"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
