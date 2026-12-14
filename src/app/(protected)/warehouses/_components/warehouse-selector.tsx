"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { Combobox } from "@/components/ui/combobox";

import type { WarehouseListItem } from "../../production/_data/get-warehouses-list";

interface WarehouseSelectorProps {
  warehouses: WarehouseListItem[];
  selectedWarehouseId?: string;
}

export function WarehouseSelector({
  warehouses,
  selectedWarehouseId,
}: WarehouseSelectorProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const current = selectedWarehouseId ?? searchParams.get("warehouse") ?? "";

  const navigate = (warehouseId: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (warehouseId) {
      params.set("warehouse", warehouseId);
    } else {
      params.delete("warehouse");
    }
    router.push(`${pathname}?${params.toString()}`);
  };

  if (warehouses.length === 0) {
    return null;
  }

  return (
    <Combobox
      options={warehouses.map((w) => ({ value: w.id, label: w.name }))}
      value={current}
      onValueChange={navigate}
      placeholder="Selecione um galpão"
      searchPlaceholder="Buscar galpão..."
      emptyMessage="Nenhum galpão encontrado."
      className="w-52"
    />
  );
}
