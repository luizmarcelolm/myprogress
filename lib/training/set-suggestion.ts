import { calibrateNextWeight, suggestForNextSession, type PerformedSet } from "./progression";

/** The app only advises a change of load; the person is the one who changes it. */
export type LoadAdvice = { direction: "up" | "down"; weightKg: number };

export type SetSuggestion = {
  /** Null while the person still has to type the first load of a brand new exercise. */
  weightKg: number | null;
  reps: number;
  /** First session of this exercise: the load is found by trying (docs/escopo.md 4.5). */
  calibrating: boolean;
  advice: LoadAdvice | null;
};

const lastOf = (sets: readonly PerformedSet[]) =>
  [...sets].sort((a, b) => a.setNumber - b.setNumber).at(-1);

function adviceFor(currentKg: number, targetKg: number): LoadAdvice | null {
  if (targetKg === currentKg) return null;
  return { direction: targetKg > currentKg ? "up" : "down", weightKg: targetKg };
}

/**
 * What the next set opens with: always the load and repetitions of the last set the person did,
 * today or in the last finished workout (docs/escopo.md 4.5). The progression rules never change
 * these numbers, they only produce an advice.
 */
export function suggestSet(args: {
  history: readonly PerformedSet[] | null;
  doneToday: readonly PerformedSet[];
  plannedSets: number;
  repMin: number;
  repMax: number;
  step: number;
}): SetSuggestion {
  const { history, doneToday, plannedSets, repMin, repMax, step } = args;
  const today = lastOf(doneToday);
  const previous = lastOf(history ?? []);
  const calibrating = previous === undefined;
  const last = today ?? previous;

  if (!last) {
    return { weightKg: step === 0 ? 0 : null, reps: repMax, calibrating, advice: null };
  }
  const opening = { weightKg: last.weightKg, reps: last.reps, calibrating };
  if (step === 0) return { ...opening, advice: null };
  if (!history || calibrating) {
    const target = calibrateNextWeight(last.weightKg, last.effort, step);
    return { ...opening, advice: adviceFor(last.weightKg, target) };
  }

  const next = suggestForNextSession({ lastSets: history, plannedSets, repMin, repMax, step });
  const advice = next.outcome === "keep" ? null : adviceFor(last.weightKg, next.weightKg);
  // Already changed the load today (the advice would point the other way), or today is hard.
  const outdated = advice?.direction !== next.outcome;
  const tooHardToday = next.outcome === "up" && today?.effort === "hard";
  return { ...opening, advice: outdated || tooHardToday ? null : advice };
}
