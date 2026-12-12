import { z } from "zod";

export const addStockEntrySchema = z.object({
  itemId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data é obrigatória"),
  quantity: z.number().int().min(1, "Quantidade deve ser maior que zero"),
  unitCostInCents: z.number().int().min(0, "Valor unitário inválido"),
  reason: z.string().trim().optional(),
});

export type AddStockEntrySchema = z.infer<typeof addStockEntrySchema>;
