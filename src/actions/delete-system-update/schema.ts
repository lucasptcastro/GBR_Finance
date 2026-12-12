import { z } from "zod";

export const deleteSystemUpdateSchema = z.object({
  id: z.uuid(),
});

export type DeleteSystemUpdateSchema = z.infer<typeof deleteSystemUpdateSchema>;
