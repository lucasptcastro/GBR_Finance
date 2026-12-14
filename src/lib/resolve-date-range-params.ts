import dayjs from "dayjs";

export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Lê `from`/`to` (YYYY-MM-DD) da URL. Sem período válido, usa o mesmo padrão
 * do RangeDatePicker (`defaultRange`), para servidor e seletor mostrarem o mesmo.
 */
export function resolveDateRangeParams(
  params: { from?: string; to?: string },
  defaultRange: "month" | "year",
): { from: string; to: string } {
  const { from, to } = params;

  if (from && to && ISO_DATE.test(from) && ISO_DATE.test(to)) {
    return { from, to };
  }

  return {
    from: dayjs().startOf(defaultRange).format("YYYY-MM-DD"),
    to: dayjs().endOf(defaultRange).format("YYYY-MM-DD"),
  };
}
