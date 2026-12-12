import { z } from "zod";

export const adjustStockSchema = z.object({
  itemId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data é obrigatória"),
  // Positivo = entrada, negativo = saída
  quantity: z
    .number()
    .int()
    .refine((v) => v !== 0, "Quantidade não pode ser zero"),
  reason: z.string().trim().min(1, "Informe o motivo do ajuste"),
});

export type AdjustStockSchema = z.infer<typeof adjustStockSchema>;
