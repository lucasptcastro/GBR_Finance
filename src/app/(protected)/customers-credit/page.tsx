import { eq } from "drizzle-orm";
import { CheckCircle, Clock, Receipt, Users } from "lucide-react";
import { headers } from "next/headers";

import { db } from "@/db";
import { bankAccountsTable } from "@/db/schema";
import { auth } from "@/lib/auth";
import { resolveDateRangeParams } from "@/lib/resolve-date-range-params";

import { RangeDatePicker } from "../_components/range-date-picker";
import { SummaryCard } from "../_components/summary-card";
import { formatCurrency } from "../sales/_components/sale-labels";
import { CustomersCreditTable } from "./_components/customers-credit-table";
import { getCreditSales } from "./_data/get-customers-credit";

interface CustomersCreditPageProps {
  searchParams: Promise<{
    from?: string;
    to?: string;
  }>;
}

export default async function CustomersCreditPage({
  searchParams,
}: CustomersCreditPageProps) {
  const session = await auth.api.getSession({ headers: await headers() });

  // Padrão "year": dívida costuma atravessar meses, um mês só esconderia parte dela
  const { from, to } = resolveDateRangeParams(await searchParams, "year");

  const [sales, bankAccounts] = await Promise.all([
    getCreditSales({ from, to }),
    session?.user
      ? db.query.bankAccountsTable.findMany({
          where: eq(bankAccountsTable.userId, session.user.id),
          columns: { id: true, name: true, color: true },
          orderBy: (t, { asc }) => [asc(t.name)],
        })
      : [],
  ]);

  const totalRemaining = sales.reduce(
    (sum, s) => sum + s.totalAmountInCents - s.paidAmountInCents,
    0,
  );
  const totalPaid = sales.reduce((sum, s) => sum + s.paidAmountInCents, 0);
  const debtorsCount = new Set(sales.map((s) => s.customerId)).size;
  const partialCount = sales.filter(
    (s) => s.status === "partially_paid",
  ).length;

  const cards = [
    {
      title: "Saldo devedor",
      amount: formatCurrency(totalRemaining),
      icon: (
        <div className="rounded-sm bg-red-500/10 p-1.5">
          <Clock size={16} className="text-red-500" />
        </div>
      ),
    },
    {
      title: "Já pago (parcelas)",
      amount: formatCurrency(totalPaid),
      icon: (
        <div className="rounded-sm bg-green-500/10 p-1.5">
          <CheckCircle size={16} className="text-green-500" />
        </div>
      ),
    },
    {
      title: "Clientes devedores",
      amount: debtorsCount.toLocaleString("pt-BR"),
      icon: (
        <div className="rounded-sm bg-blue-500/10 p-1.5">
          <Users size={16} className="text-blue-500" />
        </div>
      ),
    },
    {
      title: `Vendas em aberto (${partialCount} ${
        partialCount === 1 ? "parcial" : "parciais"
      })`,
      amount: sales.length.toLocaleString("pt-BR"),
      icon: (
        <div className="rounded-sm bg-amber-500/10 p-1.5">
          <Receipt size={16} className="text-amber-500" />
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Crediário</h1>
          <p className="text-muted-foreground text-sm">
            Clientes com saldo devedor em crediário.
          </p>
        </div>
        <div className="flex w-full sm:w-auto">
          <RangeDatePicker defaultRange="year" />
        </div>
      </div>

      <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <SummaryCard
            className="gap-3 py-4"
            key={card.title}
            icon={card.icon}
            title={card.title}
            amount={card.amount}
          />
        ))}
      </div>

      <CustomersCreditTable sales={sales} bankAccounts={bankAccounts} />
    </div>
  );
}
