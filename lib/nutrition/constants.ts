// Values from docs/escopo.md section 5.1. Change a rule only by changing its source.

export type Sex = "male" | "female";
export type Goal = "recomposition" | "muscle_gain";

export const ACTIVITY_LEVELS = [
  { factor: 1.2, label: "Sedentário", hint: "Quase não se exercita" },
  { factor: 1.375, label: "Leve", hint: "Exercício leve 1 a 3 dias" },
  { factor: 1.55, label: "Moderado", hint: "Ex.: trabalho sentado + 5 treinos" },
  { factor: 1.725, label: "Alto", hint: "Trabalho pesado ou treino intenso diário" },
] as const;

export type ActivityFactor = (typeof ACTIVITY_LEVELS)[number]["factor"];
export const ACTIVITY_FACTORS: readonly number[] = ACTIVITY_LEVELS.map((l) => l.factor);

/** Recomposition: total expenditure minus 10%. */
export const RECOMPOSITION_DEFICIT = 0.1;
/** Muscle gain: the scope gives a 5-10% range; 5% was chosen by the owner (conservative). */
export const MUSCLE_GAIN_SURPLUS = 0.05;
/** Protein: 1.6 g per kg of body weight per day. */
export const PROTEIN_G_PER_KG = 1.6;
/** Fat: at least 20% of the calories. Carbohydrate is the rest. */
export const FAT_MIN_SHARE = 0.2;
/** Calorie targets are shown and stored rounded to the nearest 10 kcal. */
export const CALORIE_ROUNDING = 10;

export const GOAL_LABELS: Record<Goal, string> = {
  recomposition: "Recomposição",
  muscle_gain: "Ganho de massa",
};
