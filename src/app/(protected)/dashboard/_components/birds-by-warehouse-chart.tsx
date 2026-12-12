"use client";

import { Bird } from "lucide-react";
import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  XAxis,
  YAxis,
} from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { BirdsByWarehouse } from "../_data/get-birds-by-warehouse";

interface BirdsByWarehouseChartProps {
  data: BirdsByWarehouse[];
}

const COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

type Metric = "deadBirds" | "aliveBirds";

const METRICS: { value: Metric; label: string }[] = [
  { value: "deadBirds", label: "Aves Mortas (período)" },
  { value: "aliveBirds", label: "Aves Vivas (hoje)" },
];

export function BirdsByWarehouseChart({ data }: BirdsByWarehouseChartProps) {
  const [metric, setMetric] = useState<Metric>("deadBirds");

  const chartData = data.map((d, idx) => ({
    name: d.warehouseName,
    value: d[metric],
    color: COLORS[idx % COLORS.length],
  }));

  const config = {
    value: { label: METRICS.find((m) => m.value === metric)?.label },
  };

  const formatValue = (v: number) => `${v.toLocaleString("pt-BR")} aves`;

  if (data.length === 0) {
    return (
      <Card className="bg-transparent shadow-none">
        <CardHeader className="flex flex-row items-center gap-3 py-4">
          <div className="bg-primary/10 rounded-sm p-1.5">
            <Bird size={16} className="text-primary" />
          </div>
          <CardTitle className="text-base">Aves por Galpão</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            Nenhum dado disponível.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-transparent shadow-none">
      <CardHeader className="flex flex-row items-center justify-between py-4">
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 rounded-sm p-1.5">
            <Bird size={16} className="text-primary" />
          </div>
          <CardTitle className="text-base">Aves por Galpão</CardTitle>
        </div>
        <Select value={metric} onValueChange={(v) => setMetric(v as Metric)}>
          <SelectTrigger className="h-8 w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {METRICS.map((m) => (
              <SelectItem key={m.value} value={m.value}>
                {m.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent>
        <ChartContainer config={config} className="h-[260px] w-full">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ right: 60, left: 8 }}
          >
            <CartesianGrid horizontal={false} />
            <YAxis
              dataKey="name"
              type="category"
              tickLine={false}
              axisLine={false}
              width={90}
              tick={{ fontSize: 12 }}
            />
            <XAxis type="number" hide />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  formatter={(value) => [
                    formatValue(Number(value)),
                    METRICS.find((m) => m.value === metric)?.label,
                  ]}
                />
              }
            />
            <Bar dataKey="value" radius={4}>
              {chartData.map((entry, idx) => (
                <Cell key={idx} fill={entry.color} />
              ))}
              <LabelList
                dataKey="value"
                position="right"
                formatter={(v: unknown) => formatValue(Number(v))}
                className="fill-foreground text-xs"
              />
            </Bar>
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
