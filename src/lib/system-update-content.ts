import { z } from "zod";

/**
 * Ícones que um item de novidade pode usar.
 *
 * Lista fechada de propósito: quem gera as novidades é a IA, e ela escolhe por
 * nome. Cada nome tem um ícone do lucide em `system-update-icon.tsx`.
 */
export const SYSTEM_UPDATE_ICONS = [
  "sparkles",
  "bell",
  "calendar",
  "chart",
  "egg",
  "warehouse",
  "truck",
  "bank",
  "wallet",
  "receipt",
  "credit-card",
  "users",
  "user-plus",
  "file-text",
  "download",
  "upload",
  "message",
  "mail",
  "search",
  "filter",
  "settings",
  "shield",
  "smartphone",
  "zap",
  "palette",
  "history",
  "trash",
  "check",
] as const;

export type SystemUpdateIcon = (typeof SYSTEM_UPDATE_ICONS)[number];

export const DEFAULT_SYSTEM_UPDATE_ICON: SystemUpdateIcon = "sparkles";

export const systemUpdateItemSchema = z.object({
  icon: z.enum(SYSTEM_UPDATE_ICONS),
  text: z
    .string()
    .trim()
    .min(1, "O texto do item é obrigatório")
    .max(160, "Item longo demais: use no máximo 160 caracteres"),
});

export type SystemUpdateItem = z.infer<typeof systemUpdateItemSchema>;

export const systemUpdateItemsSchema = z
  .array(systemUpdateItemSchema)
  .min(1, "Pelo menos um item é obrigatório")
  .max(6, "No máximo 6 itens por atualização");

/** Formato do arquivo que a IA gera e o script `updates:publish` grava. */
export const systemUpdatePayloadSchema = z.object({
  version: z
    .string()
    .regex(/^\d+\.\d+\.\d+$/, "Versão deve estar no formato 1.2.3"),
  items: systemUpdateItemsSchema,
});

export type SystemUpdatePayload = z.infer<typeof systemUpdatePayloadSchema>;
