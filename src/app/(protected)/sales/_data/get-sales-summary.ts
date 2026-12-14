import type { SaleWithRelations } from "./get-sales";

export type SalesSummary = {
  totalAmountInCents: number;
  totalTrays: number;
  receivedInCents: number;
  receivableInCents: number;
  pendingSalesCount: number;
};

export function getSalesSummary(sales: SaleWithRelations[]): SalesSummary {
  return sales.reduce<SalesSummary>(
    (summary, sale) => {
      // Venda à vista nasce "paid" sem linhas em sale_payments: o recebido é o total.
      // Crediário em aberto: o recebido é a soma das parcelas lançadas.
      const received =
        sale.status === "paid"
          ? sale.totalAmountInCents
          : sale.payments.reduce((sum, p) => sum + p.amountInCents, 0);

      const receivable = Math.max(sale.totalAmountInCents - received, 0);

      return {
        totalAmountInCents:
          summary.totalAmountInCents + sale.totalAmountInCents,
        totalTrays: summary.totalTrays + sale.traysSold,
        receivedInCents: summary.receivedInCents + received,
        receivableInCents: summary.receivableInCents + receivable,
        pendingSalesCount:
          summary.pendingSalesCount + (sale.status === "paid" ? 0 : 1),
      };
    },
    {
      totalAmountInCents: 0,
      totalTrays: 0,
      receivedInCents: 0,
      receivableInCents: 0,
      pendingSalesCount: 0,
    },
  );
}
