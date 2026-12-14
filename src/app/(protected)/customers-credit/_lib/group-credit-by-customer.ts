import type { CreditSale } from "../_data/get-customers-credit";

export interface CustomerCreditSummary {
  customerId: string;
  customerName: string;
  totalOwedInCents: number;
  totalPaidInCents: number;
  remainingInCents: number;
  salesCount: number;
  pendingSales: CreditSale[];
}

/**
 * Agrupa as vendas em aberto por cliente, do maior saldo devedor para o menor.
 * Função pura: roda no cliente depois dos filtros, então os totais de cada
 * linha refletem só as vendas visíveis.
 */
export function groupCreditByCustomer(
  sales: CreditSale[],
): CustomerCreditSummary[] {
  const grouped = new Map<string, CustomerCreditSummary>();

  for (const sale of sales) {
    const remaining = sale.totalAmountInCents - sale.paidAmountInCents;
    const existing = grouped.get(sale.customerId);

    if (existing) {
      existing.totalOwedInCents += sale.totalAmountInCents;
      existing.totalPaidInCents += sale.paidAmountInCents;
      existing.remainingInCents += remaining;
      existing.salesCount += 1;
      existing.pendingSales.push(sale);
    } else {
      grouped.set(sale.customerId, {
        customerId: sale.customerId,
        customerName: sale.customerName,
        totalOwedInCents: sale.totalAmountInCents,
        totalPaidInCents: sale.paidAmountInCents,
        remainingInCents: remaining,
        salesCount: 1,
        pendingSales: [sale],
      });
    }
  }

  return Array.from(grouped.values()).sort(
    (a, b) => b.remainingInCents - a.remainingInCents,
  );
}
