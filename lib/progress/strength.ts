/** Main lifts that make up the "strength" of the report (docs/escopo.md 6.1): presses, rows, pulldowns, leg press, hip thrust. */
export const MAIN_LIFT_SLUGS = [
  "supino-halteres",
  "supino-maquina",
  "supino-inclinado-halteres",
  "remada-sentada-maquina",
  "remada-sentada-cabo",
  "remada-unilateral-halter",
  "remada-curvada-halteres",
  "puxada-frontal",
  "puxada-neutra",
  "leg-press-parcial",
  "elevacao-pelvica",
] as const;

export const isMainLift = (slug: string): boolean =>
  (MAIN_LIFT_SLUGS as readonly string[]).includes(slug);

/** Epley (1985): estimated strength = load x (1 + repetitions / 30). */
export function epley(weightKg: number, reps: number): number {
  return weightKg * (1 + reps / 30);
}

export type LoggedLift = { slug: string; weightKg: number; reps: number };

/** The best set of the week for each main lift, as estimated strength (kg, 1 decimal). */
export function weeklyStrength(sets: readonly LoggedLift[]): Record<string, number> {
  const best: Record<string, number> = {};
  for (const set of sets) {
    if (!isMainLift(set.slug) || set.weightKg <= 0) continue;
    const estimate = epley(set.weightKg, set.reps);
    if (estimate > (best[set.slug] ?? 0)) best[set.slug] = estimate;
  }
  return Object.fromEntries(
    Object.entries(best).map(([slug, value]) => [slug, Math.round(value * 10) / 10]),
  );
}

export type StrengthTrend = {
  up: string[];
  same: string[];
  down: string[];
  /** Lifts lower than the week before AND that week lower than the one before it. */
  decliningTwoWeeks: string[];
};

/**
 * Compares this week with the previous one, lift by lift (only lifts trained in both weeks).
 * `weeks` is [two weeks ago, last week, this week]; any of them may be empty.
 * Equal means the same estimate at one decimal; the scope gives no tolerance.
 */
export function strengthTrend(
  weeks: readonly [Record<string, number>, Record<string, number>, Record<string, number>],
): StrengthTrend {
  const [twoAgo, last, now] = weeks;
  const trend: StrengthTrend = { up: [], same: [], down: [], decliningTwoWeeks: [] };
  for (const [slug, value] of Object.entries(now)) {
    const before = last[slug];
    if (before === undefined) continue;
    if (value > before) trend.up.push(slug);
    else if (value < before) {
      trend.down.push(slug);
      const earlier = twoAgo[slug];
      if (earlier !== undefined && before < earlier) trend.decliningTwoWeeks.push(slug);
    } else trend.same.push(slug);
  }
  return trend;
}
