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

import { RangeDatePicker } from "../_components/range-date-picker";
import { AddWarehouseButton } from "./_components/add-warehouse-button";
import { BirdsSummaryCard } from "./_components/birds-summary-card";
import { WarehouseSelector } from "./_components/warehouse-selector";
import { WarehousesTable } from "./_components/warehouses-table";
import { getWarehouseSummaryByDateRange } from "./_data/get-warehouse-summary-by-date-range";
import { getWarehouses } from "./_data/get-warehouses";
import { getWarehousesList } from "../production/_data/get-warehouses-list";

interface WarehousesPageProps {
  searchParams: Promise<{
    warehouse?: string;
    from?: string;
    to?: string;
  }>;
}

export default async function WarehousesPage({
  searchParams,
}: WarehousesPageProps) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/");
  }

  const { warehouse, from, to } = await searchParams;

  const [warehousesList, warehouses] = await Promise.all([
    getWarehousesList(),
    getWarehouses(),
  ]);

  // Sem galpão na URL, usa o primeiro da lista. Não redireciona: um redirect
  // depois do loading.tsx já ter sido enviado vira redirect no cliente e deixa
  // a tela vazia até a segunda navegação terminar.
  const selectedWarehouseId = warehouse ?? warehousesList[0]?.id;

  const selectedWarehouseName = warehousesList.find(
    (w) => w.id === selectedWarehouseId,
  )?.name;

  const summary = selectedWarehouseId
    ? await getWarehouseSummaryByDateRange(selectedWarehouseId, from, to)
    : null;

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
                  Galpões
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          <PageTitle>Galpões</PageTitle>
          <PageDescription>
            <span className="text-muted-foreground font-sans font-medium">
              Gerencie os galpões e acompanhe os lotes de aves com suas idades
              atualizadas automaticamente
            </span>
          </PageDescription>
        </PageHeaderContent>
        <PageActions>
          <div className="flex w-full flex-col items-end justify-end gap-3 sm:flex-row">
            <RangeDatePicker />
            <WarehouseSelector
              warehouses={warehousesList}
              selectedWarehouseId={selectedWarehouseId}
            />
            <AddWarehouseButton />
          </div>
        </PageActions>
      </PageHeader>

      <PageContent>
        {selectedWarehouseId && summary && (
          <div className="mb-6 grid w-full grid-cols-1 gap-6 min-[500px]:grid-cols-2 min-[750px]:grid-cols-3 min-[1100px]:grid-cols-4 min-[1400px]:grid-cols-5">
            {/* Aves do galpão selecionado. Ração e ovos ficam no Estoque. */}
            <div className="flex flex-col gap-2">
              <p className="text-muted-foreground text-xs font-medium uppercase">
                {selectedWarehouseName ?? "Galpão selecionado"}
              </p>
              <BirdsSummaryCard
                birdsAvailable={summary.birdsAvailable}
                totalBirdsRegistered={summary.totalBirdsRegistered}
                deadBirdsInPeriod={summary.deadBirdsInPeriod}
                mortalityPercentage={summary.mortalityPercentage}
              />
            </div>
          </div>
        )}

        <WarehousesTable warehouses={warehouses} />
      </PageContent>
    </PageContainer>
  );
}
