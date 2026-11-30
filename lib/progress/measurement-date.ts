import { addDays } from "./week";

/** How far back a forgotten measurement can still be registered. */
export const MEASUREMENT_DAYS_BACK = 365;

/** A real calendar day (YYYY-MM-DD), not in the future and not older than a year. */
export function isValidMeasurementDate(date: string, today: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const real = new Date(Date.UTC(y, m - 1, d));
  if (real.getUTCFullYear() !== y || real.getUTCMonth() !== m - 1 || real.getUTCDate() !== d) {
    return false;
  }
  return date <= today && date >= addDays(today, -MEASUREMENT_DAYS_BACK);
}
