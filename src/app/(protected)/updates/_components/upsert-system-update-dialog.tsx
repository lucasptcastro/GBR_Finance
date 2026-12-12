"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, X } from "lucide-react";
import { useAction } from "next-safe-action/hooks";
import { useEffect } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { upsertSystemUpdate } from "@/actions/upsert-system-update";
import { SystemUpdateIcon } from "@/app/_components/system-update-icon";
import { Button } from "@/components/ui/button";
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { systemUpdatesTable } from "@/db/schema";
import {
  DEFAULT_SYSTEM_UPDATE_ICON,
  SYSTEM_UPDATE_ICONS,
  type SystemUpdateItem,
  systemUpdateItemsSchema,
} from "@/lib/system-update-content";

interface UpsertSystemUpdateDialogProps {
  isOpen: boolean;
  onSuccess?: () => void;
  systemUpdate?: typeof systemUpdatesTable.$inferSelect;
}

const formSchema = z.object({
  version: z.string().trim().min(1, "A versão é obrigatória."),
  description: systemUpdateItemsSchema,
});

type FormData = z.infer<typeof formSchema>;

const emptyItem = (): SystemUpdateItem => ({
  icon: DEFAULT_SYSTEM_UPDATE_ICON,
  text: "",
});

const MAX_ITEMS = 6;

export const UpsertSystemUpdateDialog = ({
  isOpen,
  onSuccess,
  systemUpdate,
}: UpsertSystemUpdateDialogProps) => {
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      version: systemUpdate?.version ?? "",
      description: systemUpdate?.description ?? [emptyItem()],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "description",
  });

  const upsertSystemUpdateAction = useAction(upsertSystemUpdate, {
    onSuccess: () => {
      toast.success(
        systemUpdate
          ? "Atualização do sistema editada com sucesso"
          : "Atualização do sistema adicionada com sucesso",
      );
      onSuccess?.();
    },
    onError: ({ error }) => {
      toast.error(
        error.serverError ??
          "Erro ao salvar a atualização do sistema. Tente novamente.",
      );
    },
  });

  const onSubmit = (values: FormData) => {
    upsertSystemUpdateAction.execute({
      ...values,
      id: systemUpdate?.id, // com id, edita a atualização existente
    });
  };

  // reseta o formulário quando o dialog é aberto
  useEffect(() => {
    if (isOpen) {
      form.reset({
        version: systemUpdate?.version ?? "",
        description: systemUpdate?.description ?? [emptyItem()],
      });
    }
  }, [isOpen, systemUpdate, form]);

  const { errors } = form.formState;

  return (
    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>
          {systemUpdate ? "Editar atualização" : "Adicionar atualização"}
        </DialogTitle>
        <DialogDescription>
          Os itens aparecem no aviso de novidades para todos os usuários.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <Field data-invalid={!!errors.version}>
          <FieldLabel>Versão</FieldLabel>
          <Input
            placeholder="Ex: 1.0.0"
            {...form.register("version")}
            aria-invalid={!!errors.version}
          />
          {errors.version && <FieldError errors={[errors.version]} />}
        </Field>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <FieldLabel>Novidades</FieldLabel>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => append(emptyItem())}
              disabled={fields.length >= MAX_ITEMS}
            >
              <Plus className="mr-1 h-3 w-3" />
              Adicionar
            </Button>
          </div>

          {fields.map((item, index) => {
            const itemError = errors.description?.[index]?.text;

            return (
              <Field key={item.id} data-invalid={!!itemError}>
                <div className="flex items-center gap-2">
                  <Controller
                    control={form.control}
                    name={`description.${index}.icon`}
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger
                          className="w-14 shrink-0"
                          aria-label="Ícone"
                        >
                          <SystemUpdateIcon
                            name={field.value}
                            className="h-4 w-4"
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {SYSTEM_UPDATE_ICONS.map((icon) => (
                            <SelectItem key={icon} value={icon}>
                              <SystemUpdateIcon
                                name={icon}
                                className="h-4 w-4"
                              />
                              {icon}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <Input
                    placeholder="Descreva a novidade..."
                    {...form.register(`description.${index}.text`)}
                    aria-invalid={!!itemError}
                  />
                  {fields.length > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => remove(index)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  )}
                </div>
                {itemError && <FieldError errors={[itemError]} />}
              </Field>
            );
          })}
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancelar
            </Button>
          </DialogClose>
          <Button type="submit" disabled={upsertSystemUpdateAction.isPending}>
            {systemUpdate ? "Salvar" : "Adicionar"}
            {upsertSystemUpdateAction.isPending && (
              <Loader2 className="ml-2 h-4 w-4 animate-spin" />
            )}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
};
