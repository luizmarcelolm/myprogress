/** Monday of the week (Monday to Sunday) that contains `isoDate` (YYYY-MM-DD). */
export function weekStartOf(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  const sinceMonday = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - sinceMonday);
  return date.toISOString().slice(0, 10);
}

/** `isoDate` moved by `days` (negative goes back). */
export function addDays(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Monday of the week that just ended, for a given day. */
export function lastCompletedWeekStart(isoDate: string): string {
  return addDays(weekStartOf(isoDate), -7);
}

/** Monday to Sunday of the week that starts on `weekStart`. */
export function weekEnd(weekStart: string): string {
  return addDays(weekStart, 6);
}

export function isMonday(isoDate: string): boolean {
  return weekStartOf(isoDate) === isoDate;
}
