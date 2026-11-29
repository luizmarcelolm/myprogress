// Double progression and first-session calibration (docs/escopo.md 4.5).

export type Effort = "easy" | "on_point" | "hard";

export const EFFORT_LABELS: Record<Effort, string> = {
  easy: "Fácil",
  on_point: "No ponto",
  hard: "Pesado",
};

export type PerformedSet = { setNumber: number; weightKg: number; reps: number; effort: Effort };

/** Load steps. Dumbbells: +2 kg (the scope says 1 to 2 kg; 2 kg chosen by the owner). Barbell: +2 kg in total. */
export const DUMBBELL_STEP_KG = 2;
export const BARBELL_STEP_KG = 2;

/**
 * Size of one load step for a piece of equipment: dumbbell, barbell, or one plate for machines
 * and cables. Body weight has no step (0). Null when a plate step is needed but the person has
 * not told the plate weight yet.
 */
export function loadStepKg(equipment: string, plateKg: number | null): number | null {
  if (equipment === "dumbbell") return DUMBBELL_STEP_KG;
  if (equipment === "barbell") return BARBELL_STEP_KG;
  if (equipment === "bodyweight") return 0;
  return plateKg !== null && plateKg > 0 ? plateKg : null;
}

/** First session of an exercise: "easy" raises the next set one step, "hard" lowers it one step. */
export function calibrateNextWeight(weightKg: number, effort: Effort, step: number): number {
  if (effort === "easy") return weightKg + step;
  if (effort === "hard") return Math.max(0, weightKg - step);
  return weightKg;
}

export type Suggestion = {
  weightKg: number;
  reps: number;
  outcome: "up" | "down" | "keep";
};

/**
 * What to do next session with an exercise, from the sets of the last one.
 * - Down: 2 or more sets below the minimum of the range -> one step lighter.
 * - Up: the top of the range in every planned set, none marked "hard" -> one step heavier.
 * - Keep: inside the range -> same load, aim for one more repetition.
 * The sets looked at are the ones done with the final load of the session (during calibration
 * the load changes between sets). Repetitions restart at the bottom of the range after a change
 * of load; the scope does not define that, so it is a convention.
 */
export function suggestForNextSession(args: {
  lastSets: readonly PerformedSet[];
  plannedSets: number;
  repMin: number;
  repMax: number;
  step: number;
}): Suggestion {
  const { lastSets, plannedSets, repMin, repMax, step } = args;
  const ordered = [...lastSets].sort((a, b) => a.setNumber - b.setNumber);
  const last = ordered.at(-1);
  if (!last) throw new Error("No sets to build a suggestion from");
  const weightKg = last.weightKg;
  const considered = ordered.filter((s) => s.weightKg === weightKg);

  const below = considered.filter((s) => s.reps < repMin).length;
  if (below >= 2) {
    return { weightKg: Math.max(0, weightKg - step), reps: repMin, outcome: "down" };
  }
  const allAtTop =
    considered.length >= plannedSets &&
    considered.every((s) => s.reps >= repMax && s.effort !== "hard");
  if (allAtTop && step > 0) {
    return { weightKg: weightKg + step, reps: repMin, outcome: "up" };
  }
  const weakest = Math.min(...considered.map((s) => s.reps));
  return {
    weightKg,
    reps: Math.min(repMax, Math.max(repMin, weakest + 1)),
    outcome: "keep",
  };
}

/** First time with an exercise there is no load: the person types one that allows the top of the range. */
export function firstSessionReps(repMax: number): number {
  return repMax;
}
