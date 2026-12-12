import type {
  StockItemCategory,
  StockMovementSource,
} from "../_data/get-stock";

export const CATEGORY_LABELS: Record<StockItemCategory, string> = {
  egg_tray: "Bandeja de ovos",
  feed: "Ração",
  packaging: "Embalagem",
  other: "Outros",
};

export const SOURCE_LABELS: Record<StockMovementSource, string> = {
  initial: "Saldo inicial",
  purchase: "Entrada",
  sale: "Venda",
  production: "Produção",
  adjustment: "Ajuste",
};

export function formatCurrency(cents: number | null): string {
  if (cents === null) return "—";
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

/** Converte "12,50" ou "12.50" em centavos; null se inválido. */
export function parseCurrencyToCents(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (normalized === "") return null;
  const number = Number(normalized);
  if (!Number.isFinite(number) || number < 0) return null;
  return Math.round(number * 100);
}

export function formatDate(value: Date | string): string {
  const d = typeof value === "string" ? new Date(value) : value;
  // Datas gravadas à meia-noite UTC: formatar em UTC evita voltar um dia
  return d.toLocaleDateString("pt-BR", { timeZone: "UTC" });
}
