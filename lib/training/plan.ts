import type { Restriction } from "@/lib/schemas/profile";
import { isAlwaysAvailable } from "./equipment";
import { templateFor } from "./templates";
import type {
  CatalogExercise,
  GeneratedPlan,
  PlanDay,
  PlanExercise,
  TemplateItem,
  TrainingDays,
} from "./types";

export type PlanInput = {
  trainingDays: TrainingDays;
  restrictions: readonly Restriction[];
  /** Equipment the person said the gym does not have. */
  unavailableEquipment: ReadonlySet<string>;
  catalog: ReadonlyMap<string, CatalogExercise>;
};

type Rules = Pick<PlanInput, "restrictions" | "unavailableEquipment">;

/** With a restriction marked, only exercises with low load on that joint enter (4.3). */
export function allowedByRestrictions(
  exercise: CatalogExercise,
  restrictions: readonly Restriction[],
): boolean {
  if (restrictions.includes("knee") && exercise.kneeLoad !== "low") return false;
  if (restrictions.includes("shoulder") && exercise.shoulderLoad !== "low") return false;
  return true;
}

export function isUsable(exercise: CatalogExercise, rules: Rules): boolean {
  const equipmentOk =
    isAlwaysAvailable(exercise.equipment) || !rules.unavailableEquipment.has(exercise.equipment);
  return equipmentOk && allowedByRestrictions(exercise, rules.restrictions);
}

function lookup(catalog: PlanInput["catalog"], slug: string): CatalogExercise {
  const exercise = catalog.get(slug);
  if (!exercise) throw new Error(`Exercise not in catalog: ${slug}`);
  return exercise;
}

/**
 * The template exercise itself when usable; otherwise the first usable substitute, keeping the
 * sets and repetitions (4.4). Exercises that keep their own slot are placed first, so a
 * substitute never duplicates one of them in the same workout; it only repeats an exercise when
 * nothing else is left (muscle and volume are never cut).
 */
function resolveDay(items: readonly TemplateItem[], input: PlanInput): PlanExercise[] {
  const resolved: (PlanExercise | undefined)[] = items.map((templateItem) => {
    const original = lookup(input.catalog, templateItem.slug);
    return isUsable(original, input) ? { ...templateItem, substituteFor: null } : undefined;
  });
  const taken = new Set(resolved.flatMap((r) => (r ? [r.slug] : [])));
  return items.map((templateItem, index) => {
    const kept = resolved[index];
    if (kept) return kept;
    const original = lookup(input.catalog, templateItem.slug);
    const usable = original.substitutes
      .map((slug) => lookup(input.catalog, slug))
      .filter((candidate) => isUsable(candidate, input));
    const pick = usable.find((candidate) => !taken.has(candidate.slug)) ?? usable[0];
    if (!pick) throw new Error(`No usable exercise for ${templateItem.slug}`);
    taken.add(pick.slug);
    return { ...templateItem, slug: pick.slug, substituteFor: original.slug };
  });
}

export function generatePlan(input: PlanInput): GeneratedPlan {
  const template = templateFor(input.trainingDays, input.restrictions);
  const days: PlanDay[] = template.days.map((day) => ({
    name: day.name,
    exercises: resolveDay(day.items, input),
  }));
  return { split: template.split, days };
}

/**
 * Equipment still worth asking about: pieces used by the current plan that the person has not
 * answered yet. Asking happens one at a time because a "no" changes the plan (a substitute may
 * need another piece).
 */
export function nextEquipmentToAsk(
  plan: GeneratedPlan,
  catalog: PlanInput["catalog"],
  answered: ReadonlySet<string>,
): { equipment: string; exerciseSlug: string } | null {
  for (const day of plan.days) {
    for (const exercise of day.exercises) {
      const { equipment } = lookup(catalog, exercise.slug);
      if (!isAlwaysAvailable(equipment) && !answered.has(equipment)) {
        return { equipment, exerciseSlug: exercise.slug };
      }
    }
  }
  return null;
}
