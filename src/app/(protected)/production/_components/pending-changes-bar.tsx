"use client";

import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";

interface PendingChangesBarProps {
  selectedCount: number;
  changedCount: number;
  hasInvalid: boolean;
  isSaving: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function PendingChangesBar({
  selectedCount,
  changedCount,
  hasInvalid,
  isSaving,
  onCancel,
  onConfirm,
}: PendingChangesBarProps) {
  if (selectedCount === 0) return null;

  return (
    // Flutuante no rodapé: não desloca a tabela ao aparecer e fica visível ao rolar
    <div
      role="region"
      aria-label="Alterações pendentes"
      className="border-primary/40 bg-background fixed bottom-6 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 flex-col gap-3 rounded-lg border px-4 py-3 shadow-lg sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex flex-col text-sm">
        <span className="font-semibold">
          {selectedCount}{" "}
          {selectedCount === 1 ? "célula selecionada" : "células selecionadas"}{" "}
          · {changedCount} {changedCount === 1 ? "alterada" : "alteradas"}
        </span>
        <span className="text-muted-foreground">
          {hasInvalid
            ? "Corrija os valores inválidos (use números inteiros a partir de 0)."
            : "As alterações só serão salvas ao clicar em Confirmar."}
        </span>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" onClick={onCancel} disabled={isSaving}>
          Cancelar
        </Button>
        <Button
          onClick={onConfirm}
          disabled={changedCount === 0 || hasInvalid || isSaving}
        >
          Confirmar alterações
          {isSaving && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
        </Button>
      </div>
    </div>
  );
}
