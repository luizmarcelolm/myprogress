export const MUSCLES = [
  "chest",
  "back",
  "shoulders",
  "biceps",
  "triceps",
  "forearms",
  "quadriceps",
  "hamstrings",
  "glutes",
  "calves",
  "abductors",
  "lower_back",
] as const;
export type Muscle = (typeof MUSCLES)[number];

export const MUSCLE_LABELS: Record<Muscle, string> = {
  chest: "Peito",
  back: "Costas",
  shoulders: "Ombros",
  biceps: "Bíceps",
  triceps: "Tríceps",
  forearms: "Antebraço",
  quadriceps: "Quadríceps",
  hamstrings: "Posteriores",
  glutes: "Glúteos",
  calves: "Panturrilhas",
  abductors: "Abdutores",
  lower_back: "Lombar",
};

/** Joint load of an exercise (docs/escopo.md 4.3). */
export type Load = "low" | "medium" | "high";

export const SPLITS = [
  "full_body",
  "upper_lower",
  "upper_lower_push_pull_legs",
  "push_pull_legs",
] as const;
export type Split = (typeof SPLITS)[number];

/** Training days per week the app builds a plan for. */
export const TRAINING_DAYS = [2, 3, 4, 5, 6] as const;
export type TrainingDays = (typeof TRAINING_DAYS)[number];
export const isTrainingDays = (n: unknown): n is TrainingDays => TRAINING_DAYS.some((d) => d === n);
/** One entry of the exercise catalog (also the shape of the seed data). */
export type CatalogExercise = {
  slug: string;
  /** Folder name in the Free Exercise DB (yuhonas/free-exercise-db). */
  sourceId: string;
  namePt: string;
  /** Portuguese instructions, one step per item. */
  instructionsPt: string[];
  primaryMuscle: Muscle;
  secondaryMuscles: Muscle[];
  /** Specific piece of equipment (see equipment.ts). */
  equipment: string;
  isCompound: boolean;
  kneeLoad: Load;
  shoulderLoad: Load;
  /** Ordered fallbacks: same muscle, same movement pattern (docs/escopo.md 4.4). */
  substitutes: string[];
};

export type TemplateItem = { slug: string; sets: number; repMin: number; repMax: number };
export type TemplateDay = { name: string; items: TemplateItem[] };
export type Template = { split: Split; days: TemplateDay[] };

export type PlanExercise = TemplateItem & {
  /** Set when this exercise replaced the one in the template (no equipment or joint restriction). */
  substituteFor: string | null;
};
export type PlanDay = { name: string; exercises: PlanExercise[] };
export type GeneratedPlan = { split: Split; days: PlanDay[] };
