import {
  ACTIVITY_FACTORS,
  FAT_MIN_SHARE,
  CALORIE_ROUNDING,
  MUSCLE_GAIN_SURPLUS,
  PROTEIN_G_PER_KG,
  RECOMPOSITION_DEFICIT,
  type Goal,
  type Sex,
} from "./constants";

/** Resting energy expenditure, Mifflin-St Jeor (kcal/day, unrounded). */
export function restingEnergy(input: {
  sex: Sex;
  weightKg: number;
  heightCm: number;
  age: number;
}): number {
  const base = 10 * input.weightKg + 6.25 * input.heightCm - 5 * input.age;
  return input.sex === "male" ? base + 5 : base - 161;
}

/** Total daily expenditure = resting energy x activity factor. */
export function totalEnergy(resting: number, activityFactor: number): number {
  if (!ACTIVITY_FACTORS.includes(activityFactor)) {
    throw new Error(`Unknown activity factor: ${activityFactor}`);
  }
  return resting * activityFactor;
}

/** Calorie target by goal, never below the resting energy. Rounded to 10 kcal. */
export function calorieTarget(total: number, resting: number, goal: Goal): number {
  const factor = goal === "recomposition" ? 1 - RECOMPOSITION_DEFICIT : 1 + MUSCLE_GAIN_SURPLUS;
  const rounded = Math.round((total * factor) / CALORIE_ROUNDING) * CALORIE_ROUNDING;
  return Math.max(rounded, Math.ceil(resting));
}

/** Daily protein target in grams. */
export function proteinTarget(weightKg: number): number {
  return Math.round(PROTEIN_G_PER_KG * weightKg);
}

export type Targets = {
  resting: number;
  total: number;
  kcal: number;
  proteinG: number;
};

export function computeTargets(input: {
  sex: Sex;
  weightKg: number;
  heightCm: number;
  age: number;
  activityFactor: number;
  goal: Goal;
}): Targets {
  const resting = restingEnergy(input);
  const total = totalEnergy(resting, input.activityFactor);
  return {
    resting: Math.round(resting),
    total: Math.round(total),
    kcal: calorieTarget(total, resting, input.goal),
    proteinG: proteinTarget(input.weightKg),
  };
}

/**
 * Fat and carbohydrate for a calorie and protein target (docs/escopo.md 5.1): fat is 20% of the
 * calories (9 kcal/g), carbohydrate is what remains (4 kcal/g).
 */
export function macroTargets(kcal: number, proteinG: number): { fatG: number; carbG: number } {
  const fatG = Math.round((kcal * FAT_MIN_SHARE) / 9);
  const carbG = Math.max(0, Math.round((kcal - proteinG * 4 - fatG * 9) / 4));
  return { fatG, carbG };
}
