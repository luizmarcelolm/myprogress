import type { CatalogExercise, GeneratedPlan } from "./types";

export type Substitution = {
  original: CatalogExercise;
  substitute: CatalogExercise;
  sets: number;
  repMin: number;
  repMax: number;
};

/**
 * Exercises of the plan that entered in place of one that needs `equipment` (docs/escopo.md 4.4),
 * once per original/substitute pair even if it shows up on more than one training day.
 */
export function listSubstitutions(
  plan: GeneratedPlan,
  equipment: string,
  catalog: ReadonlyMap<string, CatalogExercise>,
): Substitution[] {
  const found = new Map<string, Substitution>();
  for (const day of plan.days) {
    for (const entry of day.exercises) {
      const original = entry.substituteFor ? catalog.get(entry.substituteFor) : undefined;
      const substitute = catalog.get(entry.slug);
      if (!original || !substitute || original.equipment !== equipment) continue;
      found.set(`${original.slug}>${substitute.slug}`, {
        original,
        substitute,
        sets: entry.sets,
        repMin: entry.repMin,
        repMax: entry.repMax,
      });
    }
  }
  return [...found.values()];
}
