import { z } from "zod";

const quantity = z.number().int().min(0);

export const saveEggProductionChangesSchema = z.object({
  changes: z
    .array(
      z.object({
        // Dia no formato YYYY-MM-DD
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        // Apenas os campos alterados pelo usuário
        values: z
          .object({
            traysProduced: quantity,
            eggsLeftover: quantity,
            crackedEggs: quantity,
          })
          .partial(),
        // Consumo de itens do estoque alterado: itemId -> quantidade
        items: z.record(z.string().uuid(), quantity).optional(),
      }),
    )
    .min(1),
});

export type SaveEggProductionChangesSchema = z.infer<
  typeof saveEggProductionChangesSchema
>;
