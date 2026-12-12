import { z } from "zod";

export const stockItemCategories = ["feed", "packaging", "other"] as const;

export const upsertStockItemSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Nome do item é obrigatório"),
  unit: z.string().trim().min(1, "Unidade é obrigatória"),
  category: z.enum(stockItemCategories),
  usedInProduction: z.boolean(),
  // Só na criação: saldo inicial e valor unitário
  initialQuantity: z.number().int().min(0).optional(),
  unitCostInCents: z.number().int().min(0).optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export type UpsertStockItemSchema = z.infer<typeof upsertStockItemSchema>;
