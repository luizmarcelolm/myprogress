export type DayPoint = { date: string; value: number };
export type WeekPoint = { week: string; value: number };

/** One point per week: the last value of that week (weight, waist), keyed by the Monday of the week. */
export function weeklyLatest(
  points: readonly DayPoint[],
  weekOf: (isoDate: string) => string,
): WeekPoint[] {
  const byWeek = new Map<string, DayPoint>();
  for (const point of [...points].sort((a, b) => a.date.localeCompare(b.date))) {
    byWeek.set(weekOf(point.date), point);
  }
  return [...byWeek.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([week, point]) => ({ week, value: point.value }));
}

/** One point per week: the highest value of that week (heaviest load of an exercise). */
export function weeklyMax(
  points: readonly DayPoint[],
  weekOf: (isoDate: string) => string,
): WeekPoint[] {
  const byWeek = new Map<string, number>();
  for (const point of points) {
    const week = weekOf(point.date);
    byWeek.set(week, Math.max(byWeek.get(week) ?? 0, point.value));
  }
  return [...byWeek.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([week, value]) => ({ week, value }));
}
