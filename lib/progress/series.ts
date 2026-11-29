export type DayPoint = { date: string; value: number };
export type AveragedPoint = DayPoint & { average: number };

const dayNumber = (isoDate: string) => Math.floor(Date.parse(`${isoDate}T00:00:00Z`) / 86_400_000);

/**
 * Daily values with the average of the last `window` calendar days (the day itself included),
 * counting only the days that have a value. Used for the weight line of the Progress screen.
 */
export function movingAverage(points: readonly DayPoint[], window = 7): AveragedPoint[] {
  const sorted = [...points].sort((a, b) => a.date.localeCompare(b.date));
  return sorted.map((point, index) => {
    const today = dayNumber(point.date);
    const recent = sorted.slice(0, index + 1).filter((p) => today - dayNumber(p.date) < window);
    const average = recent.reduce((sum, p) => sum + p.value, 0) / recent.length;
    return { ...point, average: Math.round(average * 100) / 100 };
  });
}

export type WeekPoint = { week: string; value: number };

/** One point per week: the last value of that week (waist), keyed by the Monday of the week. */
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
