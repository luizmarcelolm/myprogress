import type { Effort, PerformedSet } from "./progression";

/** What the workout screen needs to know about one exercise it may show. */
export type ExerciseInfo = {
  id: string;
  slug: string;
  namePt: string;
  instructionsPt: string[];
  equipment: string;
  restSeconds: number;
  /** Sets of the last finished workout that included this exercise, or null if never done. */
  history: PerformedSet[] | null;
};

/** One exercise slot of the workout (a row of the plan day). */
export type WorkoutSlot = {
  planExerciseId: string;
  sets: number;
  repMin: number;
  repMax: number;
  /** Planned exercise first, then the substitutes that fit the person (restrictions, equipment). */
  optionIds: string[];
};

export type LoggedSet = {
  id: string;
  planExerciseId: string;
  exerciseId: string;
  setNumber: number;
  weightKg: number;
  reps: number;
  effort: Effort;
};

export type WorkoutScreenData = {
  sessionId: string;
  startedAt: string;
  dayName: string;
  plateWeightKg: number | null;
  /** Finished workouts this week (Monday to Sunday) that included optional cardio. */
  cardioThisWeek: number;
  slots: WorkoutSlot[];
  exercises: Record<string, ExerciseInfo>;
  logged: LoggedSet[];
};
