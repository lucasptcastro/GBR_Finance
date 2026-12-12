"use client";

import { TableCell } from "@/components/ui/table";
import { cn } from "@/lib/utils";

interface ProductionCellProps {
  value: number;
  /** Rascunho da célula; undefined = célula não selecionada */
  draft?: string;
  isChanged: boolean;
  isInvalid: boolean;
  disabled: boolean;
  onToggle: () => void;
  onDraftChange: (value: string) => void;
  onClearSelection: () => void;
}

export function ProductionCell({
  value,
  draft,
  isChanged,
  isInvalid,
  disabled,
  onToggle,
  onDraftChange,
  onClearSelection,
}: ProductionCellProps) {
  const isSelected = draft !== undefined;
  const formatted = value.toLocaleString("pt-BR");

  return (
    <TableCell
      className={cn(
        "relative cursor-pointer transition-colors select-none",
        !isSelected && "hover:bg-muted/50",
        isSelected &&
          "bg-primary/10 ring-primary focus-within:bg-primary/20 ring-2 ring-inset",
        isSelected &&
          isInvalid &&
          "bg-destructive/10 ring-destructive focus-within:bg-destructive/15",
      )}
      onClick={() => {
        if (!disabled) onToggle();
      }}
      aria-selected={isSelected}
    >
      {isSelected ? (
        <>
          {/* Mantém a largura/altura da célula: o input ocupa o mesmo espaço */}
          <span aria-hidden className="invisible">
            {formatted}
          </span>
          <input
            autoFocus
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            value={draft}
            disabled={disabled}
            aria-invalid={isInvalid}
            onChange={(e) => onDraftChange(e.target.value)}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              // Enter não salva: só o botão Confirmar grava no banco
              if (e.key === "Enter") e.preventDefault();
              if (e.key === "Escape") onClearSelection();
            }}
            className={cn(
              // Input ocupa a célula inteira, sem borda própria (a célula é o campo)
              "absolute inset-0 h-full w-full border-0 bg-transparent px-2 outline-none",
              "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
              "disabled:cursor-not-allowed disabled:opacity-60",
              isChanged && "text-primary font-semibold",
              isInvalid && "text-destructive font-semibold",
            )}
          />
        </>
      ) : (
        <span>{formatted}</span>
      )}
    </TableCell>
  );
}
