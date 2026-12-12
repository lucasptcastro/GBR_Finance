import { z } from "zod";

export const deleteStockItemSchema = z.object({
  id: z.string().uuid(),
});
