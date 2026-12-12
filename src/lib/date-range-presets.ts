/**
 * Regras puras do filtro de período (`RangeDatePicker`): atalhos, rótulo do
 * intervalo e navegação para o período anterior/seguinte. Trabalha com datas
 * locais de calendário, como a querystring `from`/`to` (AAAA-MM-DD).
 */

import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  differenceInCalendarMonths,
  endOfMonth,
  endOfWeek,
  endOfYear,
  isSameDay,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
  subDays,
  subMonths,
  subYears,
} from "date-fns";
import { ptBR } from "date-fns/locale";

export type RangeDatePickerPreset =
  | "today"
  | "yesterday"
  | "last-7-days"
  | "last-30-days"
  | "week"
  | "month"
  | "last-month"
  | "next-month"
  | "last-3-months"
  | "last-12-months"
  | "year"
  | "last-year";

export type DateRangeValue = { from: Date; to: Date };

/** Atalhos na ordem do menu, agrupados por escala. */
export const PRESET_GROUPS: {
  label: string;
  presets: { value: RangeDatePickerPreset; label: string }[];
}[] = [
  {
    label: "Dias",
    presets: [
      { value: "today", label: "Hoje" },
      { value: "yesterday", label: "Ontem" },
      { value: "last-7-days", label: "Últimos 7 dias" },
      { value: "last-30-days", label: "Últimos 30 dias" },
      { value: "week", label: "Esta semana" },
    ],
  },
  {
    label: "Meses",
    presets: [
      { value: "month", label: "Mês atual" },
      { value: "last-month", label: "Mês passado" },
      { value: "next-month", label: "Próximo mês" },
      { value: "last-3-months", label: "Últimos 3 meses" },
      { value: "last-12-months", label: "Últimos 12 meses" },
    ],
  },
  {
    label: "Anos",
    presets: [
      { value: "year", label: "Ano atual" },
      { value: "last-year", label: "Ano passado" },
    ],
  },
];

export const ALL_PRESETS = PRESET_GROUPS.flatMap((group) => group.presets);

export const PRESET_LABELS = Object.fromEntries(
  ALL_PRESETS.map((preset) => [preset.value, preset.label]),
) as Record<RangeDatePickerPreset, string>;

/** Intervalo do atalho a partir de "hoje". */
export function buildPresetRange(
  preset: RangeDatePickerPreset,
  reference: Date,
): DateRangeValue {
  const today = startOfDay(reference);

  switch (preset) {
    case "today":
      return { from: today, to: today };
    case "yesterday": {
      const yesterday = subDays(today, 1);
      return { from: yesterday, to: yesterday };
    }
    case "last-7-days":
      return { from: subDays(today, 6), to: today };
    case "last-30-days":
      return { from: subDays(today, 29), to: today };
    case "week":
      // ptBR: a semana começa no domingo, igual ao calendário.
      return {
        from: startOfWeek(today, { locale: ptBR }),
        to: startOfDay(endOfWeek(today, { locale: ptBR })),
      };
    case "month":
      return { from: startOfMonth(today), to: startOfDay(endOfMonth(today)) };
    case "last-month": {
      const month = subMonths(today, 1);
      return { from: startOfMonth(month), to: startOfDay(endOfMonth(month)) };
    }
    case "next-month": {
      const month = addMonths(today, 1);
      return { from: startOfMonth(month), to: startOfDay(endOfMonth(month)) };
    }
    case "last-3-months":
      return {
        from: startOfMonth(subMonths(today, 2)),
        to: startOfDay(endOfMonth(today)),
      };
    case "last-12-months":
      return {
        from: startOfMonth(subMonths(today, 11)),
        to: startOfDay(endOfMonth(today)),
      };
    case "year":
      return { from: startOfYear(today), to: startOfDay(endOfYear(today)) };
    case "last-year": {
      const year = subYears(today, 1);
      return { from: startOfYear(year), to: startOfDay(endOfYear(year)) };
    }
  }
}

/** Atalho que gera exatamente o intervalo informado, ou null. */
export function matchPreset(
  from: Date,
  to: Date,
  reference: Date,
): RangeDatePickerPreset | null {
  // Busca de trás para frente: quando dois atalhos coincidem (em dezembro,
  // "Últimos 12 meses" é o próprio "Ano atual"), vence o de calendário.
  return (
    [...ALL_PRESETS].reverse().find(({ value }) => {
      const range = buildPresetRange(value, reference);
      return isSameDay(range.from, from) && isSameDay(range.to, to);
    })?.value ?? null
  );
}

const MONTHS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];
const MONTH_NAMES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1);

const isFirstDayOfMonth = (date: Date) => date.getDate() === 1;
const isLastDayOfMonth = (date: Date) => isSameDay(date, endOfMonth(date));

/** Começa no dia 1 e termina no último dia de um mês: meses inteiros. */
const isWholeMonths = (from: Date, to: Date) =>
  isFirstDayOfMonth(from) && isLastDayOfMonth(to);

/**
 * Rótulo curto do intervalo, do mais natural ao mais genérico:
 * "Novembro de 2026", "2026", "Set – Nov 2026", "4 – 10 nov 2026"...
 */
export function describeDateRange(from: Date, to: Date): string {
  const fromMonth = MONTHS[from.getMonth()];
  const toMonth = MONTHS[to.getMonth()];
  const fromYear = from.getFullYear();
  const toYear = to.getFullYear();

  if (isSameDay(from, to)) {
    return `${from.getDate()} ${fromMonth} ${fromYear}`;
  }

  if (isWholeMonths(from, to)) {
    const isWholeYears = from.getMonth() === 0 && to.getMonth() === 11;
    if (isWholeYears) {
      return fromYear === toYear ? `${fromYear}` : `${fromYear} – ${toYear}`;
    }
    if (fromYear === toYear && from.getMonth() === to.getMonth()) {
      return `${MONTH_NAMES[from.getMonth()]} de ${fromYear}`;
    }
    return fromYear === toYear
      ? `${capitalize(fromMonth)} – ${capitalize(toMonth)} ${toYear}`
      : `${capitalize(fromMonth)} ${fromYear} – ${capitalize(toMonth)} ${toYear}`;
  }

  if (fromYear !== toYear) {
    return `${from.getDate()} ${fromMonth} ${fromYear} – ${to.getDate()} ${toMonth} ${toYear}`;
  }
  if (from.getMonth() === to.getMonth()) {
    return `${from.getDate()} – ${to.getDate()} ${toMonth} ${toYear}`;
  }
  return `${from.getDate()} ${fromMonth} – ${to.getDate()} ${toMonth} ${toYear}`;
}

/**
 * Período anterior (-1) ou seguinte (+1) de mesmo tamanho. Meses inteiros
 * andam em meses (fevereiro termina no dia 28/29); o resto anda em dias.
 */
export function shiftDateRange(
  from: Date,
  to: Date,
  direction: 1 | -1,
): DateRangeValue {
  if (isWholeMonths(from, to)) {
    const months = differenceInCalendarMonths(to, from) + 1;
    const nextFrom = addMonths(startOfMonth(from), months * direction);
    return {
      from: nextFrom,
      to: startOfDay(endOfMonth(addMonths(nextFrom, months - 1))),
    };
  }

  const days = differenceInCalendarDays(to, from) + 1;
  return {
    from: addDays(startOfDay(from), days * direction),
    to: addDays(startOfDay(to), days * direction),
  };
}
