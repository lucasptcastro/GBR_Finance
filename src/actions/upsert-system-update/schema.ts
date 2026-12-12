import { z } from "zod";

import { systemUpdateItemsSchema } from "@/lib/system-update-content";

export const upsertSystemUpdateSchema = z.object({
  id: z.uuid().optional(),
  version: z.string().trim().min(1, "Versão é obrigatória"),
  description: systemUpdateItemsSchema,
});

export type UpsertSystemUpdateSchema = z.infer<typeof upsertSystemUpdateSchema>;
