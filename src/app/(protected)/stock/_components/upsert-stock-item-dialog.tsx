"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Loader2 } from "lucide-react";
import { useAction } from "next-safe-action/hooks";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { upsertStockItem } from "@/actions/upsert-stock-item";
import { stockItemCategories } from "@/actions/upsert-stock-item/schema";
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
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

import type { StockItemRow } from "../_data/get-stock";
import { CATEGORY_LABELS, parseCurrencyToCents } from "./stock-labels";

interface UpsertStockItemDialogProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  item?: StockItemRow;
}

const formSchema = z.object({
  name: z.string().trim().min(1, "Nome do item é obrigatório"),
  unit: z.string().trim().min(1, "Unidade é obrigatória"),
  category: z.enum(stockItemCategories),
  usedInProduction: z.boolean(),
  initialQuantity: z.string(),
  unitCost: z.string(),
  date: z.string(),
});

type FormData = z.infer<typeof formSchema>;

function toDefaults(item?: StockItemRow): FormData {
  return {
    name: item?.name ?? "",
    unit: item?.unit ?? "",
    category: item && item.category !== "egg_tray" ? item.category : "feed",
    usedInProduction: item?.usedInProduction ?? true,
    initialQuantity: "",
    unitCost:
      item?.unitCostInCents != null
        ? (item.unitCostInCents / 100).toFixed(2)
        : "",
    date: format(new Date(), "yyyy-MM-dd"),
  };
}

export function UpsertStockItemDialog({
  isOpen,
  setIsOpen,
  item,
}: UpsertStockItemDialogProps) {
  const isEditing = Boolean(item);
  const isSystem = item?.isSystem ?? false;

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: toDefaults(item),
  });

  const upsertAction = useAction(upsertStockItem, {
    onSuccess: () => {
      toast.success(isEditing ? "Item atualizado." : "Item cadastrado.");
      setIsOpen(false);
    },
    onError: ({ error }) => {
      toast.error(error.serverError ?? "Erro ao salvar item. Tente novamente.");
    },
  });

  useEffect(() => {
    if (isOpen) form.reset(toDefaults(item));
  }, [isOpen, item, form]);

  const onSubmit = (values: FormData) => {
    const unitCostInCents = values.unitCost.trim()
      ? parseCurrencyToCents(values.unitCost)
      : undefined;
    if (unitCostInCents === null) {
      form.setError("unitCost", { message: "Valor unitário inválido" });
      return;
    }

    let initialQuantity: number | undefined;
    if (!isEditing && values.initialQuantity.trim()) {
      if (!/^\d+$/.test(values.initialQuantity.trim())) {
        form.setError("initialQuantity", {
          message: "Informe um número inteiro",
        });
        return;
      }
      initialQuantity = parseInt(values.initialQuantity, 10);
    }

    upsertAction.execute({
      id: item?.id,
      name: values.name,
      unit: values.unit,
      category: values.category,
      usedInProduction: values.usedInProduction,
      initialQuantity,
      unitCostInCents,
      date: values.date || undefined,
    });
  };

  const errors = form.formState.errors;

  return (
    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[520px]">
      <DialogHeader>
        <DialogTitle>{isEditing ? "Editar item" : "Novo item"}</DialogTitle>
        <DialogDescription>
          {isEditing
            ? "Atualize os dados do item. A quantidade muda por entradas e ajustes."
            : "Cadastre um item do estoque com a quantidade atual e o valor unitário."}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FieldGroup>
          <Field data-invalid={!!errors.name}>
            <FieldLabel>Nome do item</FieldLabel>
            <Input
              placeholder="Ex.: Ração Postura 1"
              {...form.register("name")}
              aria-invalid={!!errors.name}
            />
            {errors.name && <FieldError errors={[errors.name]} />}
          </Field>

          {!isSystem && (
            <div className="grid grid-cols-2 gap-4">
              <Controller
                name="category"
                control={form.control}
                render={({ field }) => (
                  <Field>
                    <FieldLabel>Categoria</FieldLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {stockItemCategories.map((c) => (
                          <SelectItem key={c} value={c}>
                            {CATEGORY_LABELS[c]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />

              <Field data-invalid={!!errors.unit}>
                <FieldLabel>Unidade</FieldLabel>
                <Input
                  placeholder="Ex.: saco, unidade, rolo"
                  {...form.register("unit")}
                  aria-invalid={!!errors.unit}
                />
                {errors.unit && <FieldError errors={[errors.unit]} />}
              </Field>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            {!isEditing && (
              <Field data-invalid={!!errors.initialQuantity}>
                <FieldLabel>Quantidade atual</FieldLabel>
                <Input
                  type="number"
                  min={0}
                  step={1}
                  placeholder="0"
                  {...form.register("initialQuantity")}
                  aria-invalid={!!errors.initialQuantity}
                />
                {errors.initialQuantity && (
                  <FieldError errors={[errors.initialQuantity]} />
                )}
              </Field>
            )}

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
              {isEditing && (
                <FieldDescription>
                  Novas entradas recalculam o custo médio.
                </FieldDescription>
              )}
              {errors.unitCost && <FieldError errors={[errors.unitCost]} />}
            </Field>
          </div>

          {!isSystem && (
            <Controller
              name="usedInProduction"
              control={form.control}
              render={({ field }) => (
                <Field orientation="horizontal">
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    id="usedInProduction"
                  />
                  <FieldContent>
                    <FieldLabel htmlFor="usedInProduction">
                      Usado na produção
                    </FieldLabel>
                    <FieldDescription>
                      Vira uma coluna no Acompanhamento. O consumo lançado lá
                      sai do estoque.
                    </FieldDescription>
                  </FieldContent>
                </Field>
              )}
            />
          )}
        </FieldGroup>

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancelar
            </Button>
          </DialogClose>
          <Button type="submit" disabled={upsertAction.isPending}>
            {isEditing ? "Atualizar" : "Cadastrar"}
            {upsertAction.isPending && (
              <Loader2 className="ml-2 h-4 w-4 animate-spin" />
            )}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
