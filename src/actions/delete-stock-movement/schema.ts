import { z } from "zod";

export const deleteStockMovementSchema = z.object({
  id: z.string().uuid(),
});
