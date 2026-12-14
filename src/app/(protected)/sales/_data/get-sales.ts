import { and, desc, sql } from "drizzle-orm";

import { db } from "@/db";
import { salesTable } from "@/db/schema";
import { ISO_DATE } from "@/lib/resolve-date-range-params";

export type SaleWithRelations = typeof salesTable.$inferSelect & {
  customer: { id: string; name: string } | null;
  bankAccount: { id: string; name: string; color: string } | null;
  payments: {
    id: string;
    amountInCents: number;
    paymentDate: Date;
    paymentMethod: string;
    notes: string | null;
    bankAccountId: string | null;
  }[];
};

/**
 * Vendas cujo `date` está entre `from` e `to` (inclusive), no formato YYYY-MM-DD.
 * A comparação é feita como `date` no Postgres: sem conversão de fuso horário.
 */
export async function getSales({
  from,
  to,
}: {
  from: string;
  to: string;
}): Promise<SaleWithRelations[]> {
  if (!ISO_DATE.test(from) || !ISO_DATE.test(to)) {
    throw new Error("Período inválido: use o formato YYYY-MM-DD");
  }

  const sales = await db.query.salesTable.findMany({
    where: and(
      sql`${salesTable.date} >= ${from}::date`,
      sql`${salesTable.date} <= ${to}::date`,
    ),
    with: {
      customer: {
        columns: { id: true, name: true },
      },
      bankAccount: {
        columns: { id: true, name: true, color: true },
      },
      payments: {
        columns: {
          id: true,
          amountInCents: true,
          paymentDate: true,
          paymentMethod: true,
          notes: true,
          bankAccountId: true,
        },
        orderBy: (p, { asc }) => [asc(p.paymentDate)],
      },
    },
    orderBy: [desc(salesTable.date), desc(salesTable.invoiceNumber)],
  });

  return sales as SaleWithRelations[];
}
