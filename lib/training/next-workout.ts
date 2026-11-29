export type PlanDayRef = { id: string; order: number };
export type SessionRef = { planDayId: string; startedAt: Date; finishedAt: Date | null };

export type NextWorkout = {
  dayId: string;
  /** True when that workout was started and not finished (it continues). */
  resume: boolean;
};

/**
 * Which workout is "today's" (docs/escopo.md 4.7). Workouts are never skipped: an unfinished one
 * stays as the next one, and the sequence moves on from the last finished one, wrapping around.
 */
export function nextWorkout(
  days: readonly PlanDayRef[],
  sessions: readonly SessionRef[],
): NextWorkout | null {
  const ordered = [...days].sort((a, b) => a.order - b.order);
  const first = ordered[0];
  if (!first) return null;
  const known = new Set(ordered.map((d) => d.id));
  const latest = sessions
    .filter((s) => known.has(s.planDayId))
    .reduce<SessionRef | null>(
      (best, s) => (!best || s.startedAt.getTime() > best.startedAt.getTime() ? s : best),
      null,
    );
  if (!latest) return { dayId: first.id, resume: false };
  if (!latest.finishedAt) return { dayId: latest.planDayId, resume: true };
  const index = ordered.findIndex((d) => d.id === latest.planDayId);
  const next = ordered[(index + 1) % ordered.length] ?? first;
  return { dayId: next.id, resume: false };
}
