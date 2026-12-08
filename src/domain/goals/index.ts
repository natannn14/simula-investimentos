/** Prazos de metas contados em meses de calendário (e não em blocos de 30 dias). */

export function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  const day = result.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(day, lastDay));
  return result;
}

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** Meses que faltam até o prazo, arredondando para cima. Zero significa vencido. */
export function monthsUntil(target: Date, now: Date): number {
  const goal = startOfDay(target);
  if (goal <= startOfDay(now)) return 0;
  const months = (goal.getFullYear() - now.getFullYear()) * 12 + goal.getMonth() - now.getMonth();
  return startOfDay(addMonths(now, months)) < goal ? months + 1 : months;
}
