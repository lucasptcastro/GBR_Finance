export const SALE_STATUS_LABELS: Record<string, string> = {
  pending: "Aguardando",
  partially_paid: "Parcial",
  paid: "Pago",
};

export const SALE_STATUS_VARIANTS: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  pending: "destructive",
  partially_paid: "secondary",
  paid: "default",
};

export const SALE_PAYMENT_METHOD_LABELS: Record<string, string> = {
  pix: "Pix",
  credit_card: "Cartão de crédito",
  debit_card: "Cartão de débito",
  bank_slip: "Boleto",
  crediary: "Crediário",
};

export const formatCurrency = (cents: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);

// Coluna date chega como meia-noite UTC: formatar em UTC evita mostrar o dia anterior
export const formatDate = (date: Date | string) =>
  new Date(date).toLocaleDateString("pt-BR", { timeZone: "UTC" });
