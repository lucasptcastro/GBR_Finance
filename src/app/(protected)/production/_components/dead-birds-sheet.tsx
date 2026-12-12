"use client";

import { format } from "date-fns";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useAction } from "next-safe-action/hooks";
import { useState } from "react";
import { toast } from "sonner";

import { saveDeadBirdsByWarehouse } from "@/actions/save-dead-birds-by-warehouse";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

import type {
  EggProductionDisplayRow,
  ProductionWarehouse,
} from "../_data/get-egg-production";

// Valor válido = inteiro >= 0 (vazio conta como 0); retorna null se inválido
function parseQuantity(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === "") return 0;
  if (!/^\d+$/.test(trimmed)) return null;
  return parseInt(trimmed, 10);
}

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

interface DeadBirdsSheetProps {
  /** Dia aberto; null = sheet fechada */
  row: EggProductionDisplayRow | null;
  warehouses: ProductionWarehouse[];
  onOpenChange: (open: boolean) => void;
}

export function DeadBirdsSheet({
  row,
  warehouses,
  onOpenChange,
}: DeadBirdsSheetProps) {
  return (
    <Sheet open={row !== null} onOpenChange={onOpenChange}>
      <SheetContent side="right">
        {/* key: cada dia aberto reinicia o formulário com os dados salvos */}
        {row && (
          <DeadBirdsForm
            key={toDateKey(row.date)}
            row={row}
            warehouses={warehouses}
            onClose={() => onOpenChange(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

interface DeadBirdsFormProps {
  row: EggProductionDisplayRow;
  warehouses: ProductionWarehouse[];
  onClose: () => void;
}

function DeadBirdsForm({ row, warehouses, onClose }: DeadBirdsFormProps) {
  const date = row.date instanceof Date ? row.date : new Date(row.date);

  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      warehouses.map((w) => [
        w.id,
        String(row.deadBirdsByWarehouse[w.id] ?? 0),
      ]),
    ),
  );

  const parsed = warehouses.map((w) => ({
    warehouseId: w.id,
    quantity: parseQuantity(values[w.id] ?? ""),
  }));
  const hasInvalid = parsed.some((p) => p.quantity === null);
  const total = parsed.reduce((sum, p) => sum + (p.quantity ?? 0), 0);

  const saveAction = useAction(saveDeadBirdsByWarehouse, {
    onSuccess: () => {
      toast.success("Aves mortas salvas com sucesso.");
      onClose();
    },
    onError: ({ error }) => {
      toast.error(
        error.serverError ?? "Erro ao salvar aves mortas. Tente novamente.",
      );
    },
  });

  const isSaving = saveAction.isPending;
  const hasWarehouses = warehouses.length > 0;

  const handleSave = () => {
    if (hasInvalid) return;
    saveAction.execute({
      date: toDateKey(date),
      entries: parsed.map((p) => ({
        warehouseId: p.warehouseId,
        quantity: p.quantity ?? 0,
      })),
    });
  };

  return (
    <>
      <SheetHeader>
        <SheetTitle>Aves mortas — {format(date, "dd/MM/yyyy")}</SheetTitle>
        <SheetDescription>
          Informe a quantidade de aves mortas em cada galpão.
        </SheetDescription>
      </SheetHeader>

      {!hasWarehouses ? (
        <div className="text-muted-foreground mx-4 flex flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-10 text-center text-sm">
          <p>Nenhum galpão cadastrado.</p>
          <Link
            href="/warehouses"
            className="text-primary font-medium underline underline-offset-4"
          >
            Cadastrar galpão
          </Link>
        </div>
      ) : (
        <form
          id="dead-birds-form"
          className="flex-1 overflow-y-auto px-4"
          onSubmit={(e) => {
            e.preventDefault();
            handleSave();
          }}
        >
          <FieldGroup>
            {warehouses.map((warehouse) => {
              const isInvalid =
                parseQuantity(values[warehouse.id] ?? "") === null;
              return (
                <Field key={warehouse.id} data-invalid={isInvalid}>
                  <FieldLabel htmlFor={`dead-${warehouse.id}`}>
                    {warehouse.name}
                  </FieldLabel>
                  <Input
                    id={`dead-${warehouse.id}`}
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    value={values[warehouse.id] ?? ""}
                    disabled={isSaving}
                    aria-invalid={isInvalid}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) =>
                      setValues((prev) => ({
                        ...prev,
                        [warehouse.id]: e.target.value,
                      }))
                    }
                  />
                  <FieldDescription>
                    {warehouse.aliveBirds.toLocaleString("pt-BR")} aves vivas no
                    galpão
                  </FieldDescription>
                </Field>
              );
            })}
          </FieldGroup>
        </form>
      )}

      <SheetFooter className="border-t">
        {hasWarehouses && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Total do dia</span>
            <span className="font-semibold tabular-nums">
              {total.toLocaleString("pt-BR")}
            </span>
          </div>
        )}
        {hasInvalid && (
          <p className="text-destructive text-sm">
            Use números inteiros a partir de 0.
          </p>
        )}
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={onClose}
            disabled={isSaving}
          >
            Cancelar
          </Button>
          {hasWarehouses && (
            <Button
              type="submit"
              form="dead-birds-form"
              className="flex-1"
              disabled={hasInvalid || isSaving}
            >
              Salvar
              {isSaving && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
            </Button>
          )}
        </div>
      </SheetFooter>
    </>
  );
}
