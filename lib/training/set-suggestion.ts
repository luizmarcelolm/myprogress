import { calibrateNextWeight, suggestForNextSession, type PerformedSet } from "./progression";

export type SetSuggestion = {
  /** Null while the person still has to type the first load of a brand new exercise. */
  weightKg: number | null;
  reps: number;
  /** First session of this exercise: the load is found by trying (docs/escopo.md 4.5). */
  calibrating: boolean;
};

/**
 * Load and repetitions pre-filled for the next set of an exercise in the running workout.
 * - Never done before: the first set asks for a load (the top of the range with room to spare);
 *   after that "easy" raises and "hard" lowers the next set by one step.
 * - Done before: the load and repetitions come from the double progression rule applied to the
 *   last session; after the first set, the next sets carry the load actually used.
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
  const last = doneToday.at(-1);

  if (!history || history.length === 0) {
    if (step === 0) return { weightKg: 0, reps: repMax, calibrating: true };
    if (!last) return { weightKg: null, reps: repMax, calibrating: true };
    return {
      weightKg: calibrateNextWeight(last.weightKg, last.effort, step),
      reps: repMax,
      calibrating: true,
    };
  }

  const base = suggestForNextSession({ lastSets: history, plannedSets, repMin, repMax, step });
  return {
    weightKg: last ? last.weightKg : base.weightKg,
    reps: base.reps,
    calibrating: false,
  };
}
