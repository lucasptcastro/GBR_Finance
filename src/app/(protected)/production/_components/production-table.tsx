"use client";

import {
  ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { useAction } from "next-safe-action/hooks";
import { useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { saveEggProductionChanges } from "@/actions/save-egg-production-changes";
import type { SaveEggProductionChangesSchema } from "@/actions/save-egg-production-changes/schema";
import type { DataTableFilterField } from "@/app/(protected)/_components/data-table";
import { DataTableFiltersPanel } from "@/app/(protected)/_components/data-table-filters-panel";
import { ExportDataButton } from "@/app/(protected)/_components/export-data-button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

import type {
  EggProductionDisplayRow,
  ProductionStockItem,
  ProductionWarehouse,
} from "../_data/get-egg-production";
import { DeadBirdsSheet } from "./dead-birds-sheet";
import { PendingChangesBar } from "./pending-changes-bar";
import { ProductionCell } from "./production-cell";
import { buildProductionColumns, splitEmptyTrayItem } from "./table-columns";

type FixedColumn = "traysProduced" | "eggsLeftover" | "crackedEggs";
// Colunas fixas ou "item:<id>" para o consumo de um item do estoque
type EditableColumn = FixedColumn | `item:${string}`;

// Mesma ordem das colunas em table-columns.tsx: fixas, depois os itens do
// estoque. Aves Mortas (última coluna) não é editada inline: o clique abre a
// sheet com a divisão por galpão.
const FIXED_COLUMNS: FixedColumn[] = [
  "traysProduced",
  "eggsLeftover",
  "crackedEggs",
];

const ITEM_PREFIX = "item:";

function getCellValue(row: EggProductionDisplayRow, column: EditableColumn) {
  if (column.startsWith(ITEM_PREFIX)) {
    return row.items[column.slice(ITEM_PREFIX.length)] ?? 0;
  }
  return row[column as FixedColumn];
}

type Change = SaveEggProductionChangesSchema["changes"][number];

// Abreviação de 3 letras; o "EEE" do date-fns em ptBR sai por extenso ("quinta")
const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

function toRowDate(row: EggProductionDisplayRow): Date {
  return row.date instanceof Date ? row.date : new Date(row.date);
}

function toRowId(row: EggProductionDisplayRow): string {
  const d = toRowDate(row);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function toCellKey(rowId: string, column: EditableColumn): string {
  return `${rowId}|${column}`;
}

function fromCellKey(key: string): [string, EditableColumn] {
  const [rowId, column] = key.split("|");
  return [rowId, column as EditableColumn];
}

// Valor válido = inteiro >= 0; retorna null se inválido
function parseDraft(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  return parseInt(trimmed, 10);
}

interface ProductionTableProps {
  records: EggProductionDisplayRow[];
  warehouses: ProductionWarehouse[];
  stockItems: ProductionStockItem[];
}

export function ProductionTable({
  records,
  warehouses,
  stockItems,
}: ProductionTableProps) {
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  // Células selecionadas: chave "YYYY-MM-DD|coluna" -> rascunho digitado
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  // Dia "YYYY-MM-DD" aberto na sheet de aves mortas; null = fechada
  const [deadBirdsDate, setDeadBirdsDate] = useState<string | null>(null);

  // Mesma ordem de buildProductionColumns: Bandejas Vazias logo após Bandejas Produzidas
  const editableColumns = useMemo<EditableColumn[]>(() => {
    const { emptyTrayItem, otherItems } = splitEmptyTrayItem(stockItems);
    const toItemColumn = (i: ProductionStockItem): EditableColumn =>
      `${ITEM_PREFIX}${i.id}`;
    const [traysProduced, ...restFixed] = FIXED_COLUMNS;
    return [
      traysProduced,
      ...(emptyTrayItem ? [toItemColumn(emptyTrayItem)] : []),
      ...restFixed,
      ...otherItems.map(toItemColumn),
    ];
  }, [stockItems]);

  const columns = useMemo(
    () => buildProductionColumns(stockItems),
    [stockItems],
  );

  const recordsById = useMemo(
    () => new Map(records.map((r) => [toRowId(r), r])),
    [records],
  );

  // Classifica as células selecionadas em inválidas e alteradas
  const { changes, changedKeys, invalidKeys } = useMemo(() => {
    const byDate = new Map<string, Change>();
    const changed = new Set<string>();
    const invalid = new Set<string>();

    for (const [key, draft] of Object.entries(drafts)) {
      const [rowId, column] = fromCellKey(key);
      const parsed = parseDraft(draft);

      if (parsed === null) {
        invalid.add(key);
        continue;
      }

      const record = recordsById.get(rowId);
      if (!record || parsed === getCellValue(record, column)) continue;

      changed.add(key);
      const change = byDate.get(rowId) ?? { date: rowId, values: {} };
      if (column.startsWith(ITEM_PREFIX)) {
        change.items = {
          ...change.items,
          [column.slice(ITEM_PREFIX.length)]: parsed,
        };
      } else {
        change.values = { ...change.values, [column]: parsed };
      }
      byDate.set(rowId, change);
    }

    return {
      changes: [...byDate.values()],
      changedKeys: changed,
      invalidKeys: invalid,
    };
  }, [drafts, recordsById]);

  const clearSelection = useCallback(() => setDrafts({}), []);

  const toggleCell = useCallback(
    (rowId: string, column: EditableColumn, currentValue: number) => {
      const key = toCellKey(rowId, column);
      setDrafts((prev) => {
        if (key in prev) {
          const rest = { ...prev };
          delete rest[key];
          return rest;
        }
        return { ...prev, [key]: String(currentValue) };
      });
    },
    [],
  );

  const updateDraft = useCallback((key: string, value: string) => {
    setDrafts((prev) => ({ ...prev, [key]: value }));
  }, []);

  // Total capturado no clique: o revalidate pode atualizar records antes do onSuccess
  const savingCountRef = useRef(0);

  const saveAction = useAction(saveEggProductionChanges, {
    onSuccess: () => {
      const count = savingCountRef.current;
      toast.success(
        count === 1
          ? "1 alteração salva com sucesso."
          : `${count} alterações salvas com sucesso.`,
      );
      clearSelection();
    },
    onError: ({ error }) => {
      toast.error(
        error.serverError ?? "Erro ao salvar alterações. Tente novamente.",
      );
    },
  });

  const handleConfirm = () => {
    if (changes.length === 0 || invalidKeys.size > 0) return;
    savingCountRef.current = changedKeys.size;
    saveAction.execute({ changes });
  };

  const filterFields = useMemo<DataTableFilterField[]>(() => [], []);

  const table = useReactTable({
    data: records,
    columns,
    getRowId: toRowId,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    state: { sorting, columnFilters, globalFilter },
    initialState: { columnVisibility: { month: false } },
  });

  const isSaving = saveAction.isPending;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex w-full items-center justify-end gap-2">
        <DataTableFiltersPanel table={table} filterFields={filterFields} />
        <Input
          placeholder="Procurar..."
          value={globalFilter}
          onChange={(event) => setGlobalFilter(event.target.value)}
          className="max-w-sm bg-white"
        />
        <ExportDataButton table={table} fileName="producao-ovos" />
      </div>

      <PendingChangesBar
        selectedCount={Object.keys(drafts).length}
        changedCount={changedKeys.size}
        hasInvalid={invalidKeys.size > 0}
        isSaving={isSaving}
        onCancel={clearSelection}
        onConfirm={handleConfirm}
      />

      <div className="overflow-hidden rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers
                  .filter((h) => h.column.getIsVisible())
                  .map((header) => (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </TableHead>
                  ))}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {/* Dia — somente leitura; destacado para não se confundir com os valores */}
                  <TableCell className="bg-muted/60 w-px border-r whitespace-nowrap">
                    <div className="flex items-baseline gap-1.5 px-1">
                      <span className="text-primary text-base font-bold tabular-nums">
                        {String(toRowDate(row.original).getDate()).padStart(2, "0")}
                      </span>
                      <span className="text-muted-foreground text-xs font-medium">
                        {WEEKDAYS[toRowDate(row.original).getDay()]}
                      </span>
                    </div>
                  </TableCell>

                  {/* Colunas editáveis: clique seleciona/desmarca */}
                  {editableColumns.map((col) => {
                    const key = toCellKey(row.id, col);
                    const value = getCellValue(row.original, col);
                    return (
                      <ProductionCell
                        key={col}
                        value={value}
                        draft={drafts[key]}
                        isChanged={changedKeys.has(key)}
                        isInvalid={invalidKeys.has(key)}
                        disabled={isSaving}
                        onToggle={() => toggleCell(row.id, col, value)}
                        onDraftChange={(value) => updateDraft(key, value)}
                        onClearSelection={clearSelection}
                      />
                    );
                  })}

                  {/* Aves Mortas: soma dos galpões; clique abre a sheet */}
                  <TableCell
                    className={cn(
                      "hover:bg-muted/50 cursor-pointer transition-colors select-none",
                      deadBirdsDate === row.id &&
                        "bg-primary/10 ring-primary ring-2 ring-inset",
                    )}
                    onClick={() => {
                      if (!isSaving) setDeadBirdsDate(row.id);
                    }}
                  >
                    <span>
                      {row.original.deadBirds.toLocaleString("pt-BR")}
                    </span>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={editableColumns.length + 2}
                  className="h-24 text-center"
                >
                  Nenhum registro encontrado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <DeadBirdsSheet
        row={deadBirdsDate ? (recordsById.get(deadBirdsDate) ?? null) : null}
        warehouses={warehouses}
        onOpenChange={(open) => {
          if (!open) setDeadBirdsDate(null);
        }}
      />
    </div>
  );
}
