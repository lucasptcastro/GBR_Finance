import type { MonthlyProduction } from "@/actions/get-dashboard-monthly-production-by-year";

import type { BirdsByWarehouse } from "../_data/get-birds-by-warehouse";
import { BirdsByWarehouseChart } from "./birds-by-warehouse-chart";
import { MonthlyProductionChart } from "./montlhy-production-chart";

interface DashboardChartsProps {
  monthlyProductionData: MonthlyProduction[];
  startFrom?: string;
  birdsByWarehouse?: BirdsByWarehouse[];
}

export function DashboardCharts({
  monthlyProductionData,
  startFrom,
  birdsByWarehouse,
}: DashboardChartsProps) {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 2xl:grid-cols-2">
        <MonthlyProductionChart
          monthlyProductionData={monthlyProductionData}
          startFrom={startFrom}
        />
        <BirdsByWarehouseChart data={birdsByWarehouse ?? []} />
      </div>
    </div>
  );
}
