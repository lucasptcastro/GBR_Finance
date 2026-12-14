import { and, asc, eq, ne, sql } from "drizzle-orm";

import { db } from "@/db";
import { salesTable } from "@/db/schema";
import { ISO_DATE } from "@/lib/resolve-date-range-params";

export interface CreditSale {
  id: string;
  invoiceNumber: number;
  date: Date;
  traysSold: number;
  totalAmountInCents: number;
  paidAmountInCents: number;
  status: string;
  customerId: string;
  customerName: string;
}

/**
 * Vendas em crediário ainda não quitadas, com data entre `from` e `to`
 * (YYYY-MM-DD, inclusive). Vendas sem cliente ficam de fora.
 */
export async function getCreditSales({
  from,
  to,
}: {
  from: string;
  to: string;
}): Promise<CreditSale[]> {
  if (!ISO_DATE.test(from) || !ISO_DATE.test(to)) {
    throw new Error("Período inválido: use o formato YYYY-MM-DD");
  }

  const pendingSales = await db.query.salesTable.findMany({
    where: and(
      eq(salesTable.paymentMethod, "crediary"),
      ne(salesTable.status, "paid"),
      sql`${salesTable.date} >= ${from}::date`,
      sql`${salesTable.date} <= ${to}::date`,
    ),
    with: {
      customer: { columns: { id: true, name: true } },
      payments: { columns: { amountInCents: true } },
    },
    orderBy: [asc(salesTable.date)],
  });

  return pendingSales.flatMap((sale) =>
    sale.customer
      ? [
          {
            id: sale.id,
            invoiceNumber: sale.invoiceNumber,
            date: sale.date,
            traysSold: sale.traysSold,
            totalAmountInCents: sale.totalAmountInCents,
            paidAmountInCents: sale.payments.reduce(
              (sum, p) => sum + p.amountInCents,
              0,
            ),
            status: sale.status,
            customerId: sale.customer.id,
            customerName: sale.customer.name,
          },
        ]
      : [],
  );
}
