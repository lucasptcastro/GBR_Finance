import { Clock, Egg, HandCoins, Wallet } from "lucide-react";

import { resolveDateRangeParams } from "@/lib/resolve-date-range-params";

import { RangeDatePicker } from "../_components/range-date-picker";
import { SummaryCard } from "../_components/summary-card";
import { getSaleFormData } from "./_data/get-sale-form-data";
import { getSales } from "./_data/get-sales";
import { getSalesSummary } from "./_data/get-sales-summary";
import { AddSaleButton } from "./_components/add-sale-button";
import { formatCurrency } from "./_components/sale-labels";
import { SalesTable } from "./_components/sales-table";

interface SalesPageProps {
  searchParams: Promise<{
    from?: string;
    to?: string;
  }>;
}

export default async function SalesPage({ searchParams }: SalesPageProps) {
  const { from, to } = resolveDateRangeParams(await searchParams, "month");

  const [sales, formData] = await Promise.all([
    getSales({ from, to }),
    getSaleFormData(),
  ]);

  const summary = getSalesSummary(sales);

  const cards = [
    {
      title: "Total vendido",
      amount: formatCurrency(summary.totalAmountInCents),
      icon: (
        <div className="rounded-sm bg-blue-500/10 p-1.5">
          <Wallet size={16} className="text-blue-500" />
        </div>
      ),
    },
    {
      title: "Bandejas vendidas",
      amount: summary.totalTrays.toLocaleString("pt-BR"),
      icon: (
        <div className="rounded-sm bg-amber-500/10 p-1.5">
          <Egg size={16} className="text-amber-500" />
        </div>
      ),
    },
    {
      title: "Recebido",
      amount: formatCurrency(summary.receivedInCents),
      icon: (
        <div className="rounded-sm bg-green-500/10 p-1.5">
          <HandCoins size={16} className="text-green-500" />
        </div>
      ),
    },
    {
      title: `A receber (${summary.pendingSalesCount} ${
        summary.pendingSalesCount === 1 ? "venda" : "vendas"
      })`,
      amount: formatCurrency(summary.receivableInCents),
      icon: (
        <div className="rounded-sm bg-red-500/10 p-1.5">
          <Clock size={16} className="text-red-500" />
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Vendas</h1>
          <p className="text-muted-foreground text-sm">
            Registre e gerencie a venda de bandejas de ovos.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <RangeDatePicker defaultRange="month" />
          <AddSaleButton formData={formData} />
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

      <div className="flex flex-col overflow-hidden">
        <SalesTable sales={sales} bankAccounts={formData.bankAccounts} />
      </div>
    </div>
  );
}
