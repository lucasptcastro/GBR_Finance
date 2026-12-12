"use client";

import { isSameDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  CalendarIcon,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { parseAsString, useQueryStates } from "nuqs";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  buildPresetRange,
  describeDateRange,
  matchPreset,
  PRESET_GROUPS,
  PRESET_LABELS,
  type RangeDatePickerPreset,
  shiftDateRange,
} from "@/lib/date-range-presets";
import { cn } from "@/lib/utils";

interface RangeDatePickerProps {
  className?: string;
  /** Período usado quando a URL ainda não tem `from`/`to`. */
  defaultRange?: Extract<RangeDatePickerPreset, "month" | "year">;
  /** Mostra o badge "Novo" sobre o seletor. */
  isNew?: boolean;
}

/** Atalhos relativos: o nome diz mais que as datas ("Últimos 30 dias"). */
const RELATIVE_PRESETS = new Set<RangeDatePickerPreset>([
  "today",
  "yesterday",
  "last-7-days",
  "last-30-days",
  "week",
  "last-3-months",
  "last-12-months",
]);

/** "2026-03-10" → meia-noite local (sem o desvio de fuso do `new Date(iso)`). */
function parseLocalDate(value: string | null): Date | null {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

type Draft = { from: Date | undefined; to: Date | undefined };

/**
 * Filtro de período em um único controle: setas para o período anterior e o
 * seguinte, e um popover com atalhos e calendário. No calendário a escolha é
 * um rascunho: a página só recarrega ao clicar em "Aplicar".
 */
export function RangeDatePicker({
  className,
  defaultRange = "month",
  isNew = false,
}: RangeDatePickerProps) {
  const isMobile = useIsMobile();
  const [isPending, startTransition] = React.useTransition();
  const [open, setOpen] = React.useState(false);

  // Calculado uma vez por montagem: o padrão não muda entre renders.
  const defaults = React.useMemo(() => {
    const range = buildPresetRange(defaultRange, new Date());
    return { from: formatLocalDate(range.from), to: formatLocalDate(range.to) };
  }, [defaultRange]);

  const [query, setQuery] = useQueryStates(
    {
      from: parseAsString.withDefault(defaults.from),
      to: parseAsString.withDefault(defaults.to),
    },
    // Recarrega os dados do servidor; a transição mantém o indicador ativo.
    { shallow: false, startTransition },
  );

  const from = parseLocalDate(query.from) ?? parseLocalDate(defaults.from)!;
  const to = parseLocalDate(query.to) ?? parseLocalDate(defaults.to)!;
  const activePreset = matchPreset(from, to, new Date());

  const [draft, setDraft] = React.useState<Draft>({ from, to });
  const [month, setMonth] = React.useState<Date>(from);

  const applyRange = (range: { from: Date; to: Date }) => {
    // Escolher de trás para frente também vale.
    const [start, end] =
      range.from <= range.to ? [range.from, range.to] : [range.to, range.from];
    setQuery({ from: formatLocalDate(start), to: formatLocalDate(end) });
  };

  const handleOpenChange = (next: boolean) => {
    if (next) {
      setDraft({ from, to });
      // No celular só cabe um mês; no desktop, o mês final fica à direita.
      setMonth(
        isMobile
          ? from
          : new Date(to.getFullYear(), to.getMonth() - 1, 1) < from
            ? from
            : new Date(to.getFullYear(), to.getMonth() - 1, 1),
      );
    }
    setOpen(next);
  };

  const handlePreset = (preset: RangeDatePickerPreset) => {
    applyRange(buildPresetRange(preset, new Date()));
    setOpen(false);
  };

  // Clique a clique: o 1º define o início, o 2º o fim; um 3º recomeça.
  const handleDayClick = (day: Date) => {
    setDraft((current) => {
      if (!current.from || current.to) return { from: day, to: undefined };
      if (day < current.from) return { from: day, to: current.from };
      return { from: current.from, to: day };
    });
  };

  const handleApply = () => {
    if (!draft.from) return;
    applyRange({ from: draft.from, to: draft.to ?? draft.from });
    setOpen(false);
  };

  const label = describeDateRange(from, to);
  const prefix =
    activePreset && RELATIVE_PRESETS.has(activePreset)
      ? PRESET_LABELS[activePreset]
      : null;

  const draftLabel = draft.from
    ? draft.to
      ? describeDateRange(draft.from, draft.to)
      : `${describeDateRange(draft.from, draft.from)} – escolha o fim`
    : "Escolha o início";
  const draftUnchanged =
    !!draft.from &&
    !!draft.to &&
    isSameDay(draft.from, from) &&
    isSameDay(draft.to, to);

  return (
    <div
      className={cn(
        "flex w-full items-stretch sm:w-auto",
        "[&>*]:rounded-none [&>*:first-child]:rounded-l-md [&>*:last-child]:rounded-r-md",
        className,
      )}
      role="group"
      aria-label="Período"
    >
      <Button
        variant="outline"
        size="icon"
        className="shrink-0 border-r-0"
        onClick={() => applyRange(shiftDateRange(from, to, -1))}
        disabled={isPending}
        aria-label="Período anterior"
        title="Período anterior"
      >
        <ChevronLeft />
      </Button>

      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className="relative min-w-0 flex-1 justify-between gap-2 font-normal sm:min-w-56 dark:text-white"
            aria-label={`Período: ${prefix ? `${prefix}, ` : ""}${label}. Alterar período`}
          >
            {isNew ? (
              <Badge
                aria-hidden
                className="pointer-events-none absolute -top-2.5 right-2 px-1.5 py-0 text-[10px] leading-4"
              >
                Novo
              </Badge>
            ) : null}
            <span className="flex min-w-0 items-center gap-2">
              {isPending ? (
                <Loader2 className="text-muted-foreground animate-spin" />
              ) : (
                <CalendarIcon className="text-muted-foreground" />
              )}
              {prefix ? (
                <span className="text-muted-foreground hidden shrink-0 md:inline">
                  {prefix} ·
                </span>
              ) : null}
              <span className="truncate font-medium">{label}</span>
            </span>
            <ChevronDown className="text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          collisionPadding={16}
          className="w-[calc(100vw-2rem)] max-w-max p-0"
        >
          <div className="flex flex-col md:flex-row">
            <nav
              aria-label="Atalhos de período"
              className="scrollbar-native flex gap-1 overflow-x-auto border-b p-2 md:w-44 md:flex-col md:overflow-visible md:border-r md:border-b-0"
            >
              {PRESET_GROUPS.map((group) => (
                <div
                  key={group.label}
                  className="flex shrink-0 gap-1 md:flex-col"
                >
                  <p className="text-muted-foreground hidden px-2 pt-2 pb-1 text-xs font-medium md:block">
                    {group.label}
                  </p>
                  {group.presets.map((preset) => {
                    const isActive = activePreset === preset.value;
                    return (
                      <Button
                        key={preset.value}
                        variant={isActive ? "secondary" : "ghost"}
                        size="sm"
                        className="h-8 shrink-0 justify-between gap-2 font-normal"
                        aria-pressed={isActive}
                        onClick={() => handlePreset(preset.value)}
                      >
                        {preset.label}
                        {isActive ? (
                          <Check className="hidden size-3.5 md:block" />
                        ) : null}
                      </Button>
                    );
                  })}
                </div>
              ))}
            </nav>

            <div className="flex flex-col">
              <Calendar
                mode="range"
                locale={ptBR}
                numberOfMonths={isMobile ? 1 : 2}
                month={month}
                onMonthChange={setMonth}
                selected={{ from: draft.from, to: draft.to }}
                // Com `onSelect` a seleção fica controlada pelo rascunho (sem
                // ele o DayPicker guarda uma seleção própria). A regra de
                // clique é a nossa, não a do DayPicker.
                onSelect={(_range, day) => handleDayClick(day)}
                className="mx-auto p-3 [--cell-size:--spacing(8)]"
              />
              <div className="flex flex-col gap-2 border-t p-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm" aria-live="polite" data-range-summary>
                  {draftLabel}
                </p>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setOpen(false)}
                  >
                    Cancelar
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleApply}
                    disabled={!draft.from || draftUnchanged}
                  >
                    Aplicar
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>

      <Button
        variant="outline"
        size="icon"
        className="shrink-0 border-l-0"
        onClick={() => applyRange(shiftDateRange(from, to, 1))}
        disabled={isPending}
        aria-label="Próximo período"
        title="Próximo período"
      >
        <ChevronRight />
      </Button>
    </div>
  );
}
