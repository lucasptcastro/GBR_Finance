import { z } from "zod";

export const saveDeadBirdsByWarehouseSchema = z.object({
  // Dia no formato YYYY-MM-DD
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  // Uma entrada por galpão; quantidade 0 remove o registro do galpão
  entries: z.array(
    z.object({
      warehouseId: z.string().uuid(),
      quantity: z.number().int().min(0),
    }),
  ),
});

export type SaveDeadBirdsByWarehouseSchema = z.infer<
  typeof saveDeadBirdsByWarehouseSchema
>;
