import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { nutritionTarget } from "@/db/schema";
import { computeTargets, macroTargets, restingEnergy } from "@/lib/nutrition/targets";
import { ageOn, todayInSaoPaulo } from "@/lib/profile/age";
import { getProfileInput } from "@/server/profile";

export type CurrentTargets = {
  kcal: number;
  proteinG: number;
  fatG: number;
  carbG: number;
  /** Resting energy (TMB): calories never go below it. */
  restingKcal: number;
};

/**
 * The daily targets in force: the latest saved change (weekly adjustments, profile changes) or,
 * before any was saved, the formula of docs/escopo.md 5.1 applied to the profile.
 */
export async function getTargets(userId: string): Promise<CurrentTargets | null> {
  const [profile, [saved]] = await Promise.all([
    getProfileInput(userId),
    db
      .select()
      .from(nutritionTarget)
      .where(eq(nutritionTarget.userId, userId))
      .orderBy(desc(nutritionTarget.validFrom), desc(nutritionTarget.createdAt))
      .limit(1),
  ]);
  if (!profile) return null;
  const age = ageOn(profile.birthDate, todayInSaoPaulo());
  const restingKcal = restingEnergy({ ...profile, age });
  if (saved) {
    return {
      kcal: saved.kcal,
      proteinG: saved.proteinG,
      fatG: saved.fatG,
      carbG: saved.carbG,
      restingKcal,
    };
  }
  const formula = computeTargets({ ...profile, age });
  return {
    kcal: formula.kcal,
    proteinG: formula.proteinG,
    ...macroTargets(formula.kcal, formula.proteinG),
    restingKcal,
  };
}

/** Row for a new change of the targets (fat and carbohydrate follow from calories and protein). */
export function targetRow(userId: string, kcal: number, proteinG: number, reason: string) {
  return {
    id: crypto.randomUUID(),
    userId,
    validFrom: todayInSaoPaulo(),
    kcal,
    proteinG,
    ...macroTargets(kcal, proteinG),
    reason,
  };
}

export async function saveTarget(userId: string, kcal: number, proteinG: number, reason: string) {
  await db.insert(nutritionTarget).values(targetRow(userId, kcal, proteinG, reason));
}
