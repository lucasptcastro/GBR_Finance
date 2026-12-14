import {
  ArrowRightFromLine,
  ArrowRightToLine,
  Bird,
  Egg,
  EggOff,
  Layers,
  LayoutGrid,
  Wheat,
} from "lucide-react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import {
  PageActions,
  PageContainer,
  PageContent,
  PageDescription,
  PageHeader,
  PageHeaderContent,
  PageTitle,
} from "@/app/_components/page-container";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { getEggTrayMonthlyBalance } from "@/data/get-egg-tray-monthly-balance";
import { auth } from "@/lib/auth";

import { SummaryCard } from "../_components/summary-card";
import { MonthSelector } from "./_components/month-selector";
import { ProductionTable } from "./_components/production-table";
import { getEggProduction } from "./_data/get-egg-production";

interface ProductionPageProps {
  searchParams: Promise<{ month?: string }>;
}

export default async function ProductionPage({
  searchParams,
}: ProductionPageProps) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/");
  }

  const { month } = await searchParams;

  // Mesmo fallback de getEggProduction: sem parâmetro, mês atual
  const now = new Date();
  const [targetYear, targetMonth] = month
    ? month.split("-").map(Number)
    : [now.getFullYear(), now.getMonth() + 1];

  const [productionData, eggTrayMonths] = await Promise.all([
    getEggProduction(month),
    getEggTrayMonthlyBalance(targetYear),
  ]);
  const eggTrayMonth = eggTrayMonths[targetMonth - 1];

  const {
    records,
    totalTraysThisMonth,
    totalEggsLeftoverThisMonth,
    totalCrackedEggsThisMonth,
    totalFeedUsedThisMonth,
    totalDeadBirdsThisMonth,
    currentBirdsCount,
    warehouses,
    stockItems,
  } = productionData;

  const summary = [
    {
      title: "Bandejas Produzidas",
      amount: totalTraysThisMonth.toLocaleString("pt-BR"),
      icon: (
        <div className="rounded-sm bg-green-500/10 p-1.5">
          <LayoutGrid size={16} className="text-green-500" />
        </div>
      ),
    },
    {
      title: "Ovos Sobra",
      amount: totalEggsLeftoverThisMonth.toLocaleString("pt-BR"),
      icon: (
        <div className="rounded-sm bg-yellow-500/10 p-1.5">
          <Egg size={16} className="text-yellow-500" />
        </div>
      ),
    },
    {
      title: "Ovos Trincados",
      amount: totalCrackedEggsThisMonth.toLocaleString("pt-BR"),
      icon: (
        <div className="rounded-sm bg-orange-500/10 p-1.5">
          <EggOff size={16} className="text-orange-500" />
        </div>
      ),
    },
    {
      title: "Rações Usadas",
      amount: totalFeedUsedThisMonth.toLocaleString("pt-BR"),
      icon: (
        <div className="rounded-sm bg-lime-500/10 p-1.5">
          <Wheat size={16} className="text-lime-500" />
        </div>
      ),
    },
    {
      title: "Aves Mortas",
      amount: totalDeadBirdsThisMonth.toLocaleString("pt-BR"),
      icon: (
        <div className="rounded-sm bg-red-500/10 p-1.5">
          <Bird size={16} className="text-red-500" />
        </div>
      ),
    },
    {
      title: "Aves Vivas",
      amount: currentBirdsCount.toLocaleString("pt-BR"),
      icon: (
        <div className="rounded-sm bg-blue-500/10 p-1.5">
          <Bird size={16} className="text-blue-500" />
        </div>
      ),
    },
  ];

  // Sobra de bandejas: o que sobra no fim do mês passa para o mês seguinte
  const eggTraySummary = [
    {
      title: "Sobra do mês anterior",
      amount: eggTrayMonth.opening.toLocaleString("pt-BR"),
      icon: (
        <div className="rounded-sm bg-sky-500/10 p-1.5">
          <ArrowRightToLine size={16} className="text-sky-500" />
        </div>
      ),
    },
    {
      title: "Bandejas disponíveis no mês",
      amount: eggTrayMonth.available.toLocaleString("pt-BR"),
      icon: (
        <div className="rounded-sm bg-violet-500/10 p-1.5">
          <Layers size={16} className="text-violet-500" />
        </div>
      ),
    },
    {
      title: "Sobra para o próximo mês",
      amount: eggTrayMonth.closing.toLocaleString("pt-BR"),
      icon: (
        <div className="rounded-sm bg-amber-500/10 p-1.5">
          <ArrowRightFromLine size={16} className="text-amber-500" />
        </div>
      ),
    },
  ];

  return (
    <PageContainer>
      <PageHeader>
        <PageHeaderContent>
          <Breadcrumb className="mb-6">
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink className="font-semibold">
                  Produção
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="text-primary" />
              <BreadcrumbItem>
                <BreadcrumbPage className="text-primary font-semibold">
                  Acompanhamento
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          <PageTitle>Acompanhamento de Produção</PageTitle>
          <PageDescription>
            <span className="text-muted-foreground font-sans font-medium">
              Registre e acompanhe a produção diária de ovos, incluindo
              bandejas, perdas e consumo dos itens do estoque
            </span>
          </PageDescription>
        </PageHeaderContent>
        <PageActions>
          <div className="flex w-full items-center justify-end gap-3">
            <MonthSelector />
          </div>
        </PageActions>
      </PageHeader>

      <PageContent>
        {/* auto-fit: quantos cards couberem por linha (mín. ~152px), sem breakpoints fixos */}
        <div className="grid w-full grid-cols-[repeat(auto-fit,minmax(min(100%,9.5rem),1fr))] gap-4">
          {summary.map((item) => (
            <SummaryCard
              className="gap-3 py-4"
              key={item.title}
              icon={item.icon}
              title={item.title}
              amount={item.amount}
            />
          ))}
        </div>

        <div className="flex flex-col gap-3">
          <h2 className="text-muted-foreground text-sm font-semibold">
            Estoque de bandejas no mês
          </h2>
          <div className="grid w-full grid-cols-[repeat(auto-fit,minmax(min(100%,9.5rem),1fr))] gap-4">
            {eggTraySummary.map((item) => (
              <SummaryCard
                className="gap-3 py-4"
                key={item.title}
                icon={item.icon}
                title={item.title}
                amount={item.amount}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-col space-y-6 overflow-hidden">
          {/* key: trocar o mês remonta a tabela e descarta a seleção */}
          <ProductionTable
            key={month ?? ""}
            records={records}
            warehouses={warehouses}
            stockItems={stockItems}
          />
        </div>
      </PageContent>
    </PageContainer>
  );
}
