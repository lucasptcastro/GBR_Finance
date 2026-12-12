import { Boxes, LayoutGrid, Wallet } from "lucide-react";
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
import { auth } from "@/lib/auth";

import { SummaryCard } from "../_components/summary-card";
import { AddStockItemButton } from "./_components/add-stock-item-button";
import { formatCurrency } from "./_components/stock-labels";
import { StockTable } from "./_components/stock-table";
import { getStock } from "./_data/get-stock";

export default async function StockPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/");
  }

  const { items, movementsByItem, summary } = await getStock();

  const cards = [
    {
      title: "Bandejas de ovos em estoque",
      amount: summary.eggTrays.toLocaleString("pt-BR"),
      icon: (
        <div className="rounded-sm bg-yellow-500/10 p-1.5">
          <LayoutGrid size={16} className="text-yellow-500" />
        </div>
      ),
    },
    {
      title: "Itens cadastrados",
      amount: summary.itemsCount.toLocaleString("pt-BR"),
      icon: (
        <div className="rounded-sm bg-blue-500/10 p-1.5">
          <Boxes size={16} className="text-blue-500" />
        </div>
      ),
    },
    {
      title: "Valor em insumos",
      amount: formatCurrency(summary.totalValueInCents),
      icon: (
        <div className="rounded-sm bg-green-500/10 p-1.5">
          <Wallet size={16} className="text-green-500" />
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
                  Estoque
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          <PageTitle>Estoque</PageTitle>
          <PageDescription>
            <span className="text-muted-foreground font-sans font-medium">
              Itens da granja com quantidade e valor unitário. Vendas e o
              Acompanhamento atualizam o saldo automaticamente
            </span>
          </PageDescription>
        </PageHeaderContent>
        <PageActions>
          <div className="flex w-full items-center justify-end gap-3">
            <AddStockItemButton />
          </div>
        </PageActions>
      </PageHeader>

      <PageContent>
        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-3">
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

        <StockTable items={items} movementsByItem={movementsByItem} />
      </PageContent>
    </PageContainer>
  );
}
