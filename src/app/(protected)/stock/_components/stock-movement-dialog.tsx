"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Loader2 } from "lucide-react";
import { useAction } from "next-safe-action/hooks";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { addStockEntry } from "@/actions/add-stock-entry";
import { adjustStock } from "@/actions/adjust-stock";
import { Button } from "@/components/ui/button";
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import type { StockItemRow } from "../_data/get-stock";
import { formatCurrency, parseCurrencyToCents } from "./stock-labels";

export type StockMovementMode = "entry" | "adjustment";

interface StockMovementDialogProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  item: StockItemRow;
  mode: StockMovementMode;
}

const formSchema = z.object({
  date: z.string().min(1, "Data é obrigatória"),
  quantity: z.string().min(1, "Quantidade é obrigatória"),
  unitCost: z.string(),
  reason: z.string(),
});

type FormData = z.infer<typeof formSchema>;

function toDefaults(item: StockItemRow): FormData {
  return {
    date: format(new Date(), "yyyy-MM-dd"),
    quantity: "",
    unitCost:
      item.unitCostInCents !== null
        ? (item.unitCostInCents / 100).toFixed(2)
        : "",
    reason: "",
  };
}

export function StockMovementDialog({
  isOpen,
  setIsOpen,
  item,
  mode,
}: StockMovementDialogProps) {
  const isEntry = mode === "entry";

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: toDefaults(item),
  });

  const callbacks = {
    onSuccess: () => {
      toast.success(isEntry ? "Entrada registrada." : "Ajuste registrado.");
      setIsOpen(false);
    },
    onError: ({ error }: { error: { serverError?: string } }) => {
      toast.error(error.serverError ?? "Erro ao salvar. Tente novamente.");
    },
  };

  const entryAction = useAction(addStockEntry, callbacks);
  const adjustAction = useAction(adjustStock, callbacks);
  const isPending = entryAction.isPending || adjustAction.isPending;

  useEffect(() => {
    if (isOpen) form.reset(toDefaults(item));
  }, [isOpen, item, form]);

  const onSubmit = (values: FormData) => {
    const quantity = values.quantity.trim();
    const validQuantity = isEntry ? /^\d+$/ : /^-?\d+$/;
    if (!validQuantity.test(quantity) || parseInt(quantity, 10) === 0) {
      form.setError("quantity", {
        message: isEntry
          ? "Informe um número inteiro maior que zero"
          : "Informe um número inteiro diferente de zero",
      });
      return;
    }

    if (isEntry) {
      const unitCostInCents = parseCurrencyToCents(values.unitCost);
      if (unitCostInCents === null) {
        form.setError("unitCost", { message: "Informe o valor unitário" });
        return;
      }
      entryAction.execute({
        itemId: item.id,
        date: values.date,
        quantity: parseInt(quantity, 10),
        unitCostInCents,
        reason: values.reason || undefined,
      });
    } else {
      if (!values.reason.trim()) {
        form.setError("reason", { message: "Informe o motivo do ajuste" });
        return;
      }
      adjustAction.execute({
        itemId: item.id,
        date: values.date,
        quantity: parseInt(quantity, 10),
        reason: values.reason,
      });
    }
  };

  const errors = form.formState.errors;

  return (
    <DialogContent className="sm:max-w-[480px]">
      <DialogHeader>
        <DialogTitle>
          {isEntry ? "Entrada de estoque" : "Ajuste de estoque"}
        </DialogTitle>
        <DialogDescription>
          {item.name}: saldo atual de {item.quantity.toLocaleString("pt-BR")}{" "}
          {item.unit}.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FieldGroup>
          <div className="grid grid-cols-2 gap-4">
            <Field data-invalid={!!errors.date}>
              <FieldLabel>Data</FieldLabel>
              <Input type="date" {...form.register("date")} />
              {errors.date && <FieldError errors={[errors.date]} />}
            </Field>

            <Field data-invalid={!!errors.quantity}>
              <FieldLabel>Quantidade ({item.unit})</FieldLabel>
              <Input
                type="number"
                step={1}
                min={isEntry ? 1 : undefined}
                placeholder={isEntry ? "0" : "Ex.: -5 ou 10"}
                {...form.register("quantity")}
                aria-invalid={!!errors.quantity}
              />
              {!isEntry && (
                <FieldDescription>
                  Positivo soma, negativo tira.
                </FieldDescription>
              )}
              {errors.quantity && <FieldError errors={[errors.quantity]} />}
            </Field>
          </div>

          {isEntry && (
            <Field data-invalid={!!errors.unitCost}>
              <FieldLabel>Valor unitário (R$)</FieldLabel>
              <Input
                type="number"
                min={0}
                step="0.01"
                placeholder="0,00"
                {...form.register("unitCost")}
                aria-invalid={!!errors.unitCost}
              />
              <FieldDescription>
                Custo médio atual: {formatCurrency(item.unitCostInCents)}. Ele
                será recalculado com esta entrada.
              </FieldDescription>
              {errors.unitCost && <FieldError errors={[errors.unitCost]} />}
            </Field>
          )}

          <Field data-invalid={!!errors.reason}>
            <FieldLabel>{isEntry ? "Observação" : "Motivo"}</FieldLabel>
            <Textarea
              placeholder={
                isEntry ? "Ex.: compra do fornecedor X" : "Ex.: contagem física"
              }
              {...form.register("reason")}
            />
            {errors.reason && <FieldError errors={[errors.reason]} />}
          </Field>
        </FieldGroup>

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancelar
            </Button>
          </DialogClose>
          <Button type="submit" disabled={isPending}>
            {isEntry ? "Registrar entrada" : "Registrar ajuste"}
            {isPending && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
