import { MEALS, type FoodIndex, type Menu } from "@/lib/nutrition/foods";
import { adjustMenu, type Adjustment, type Targets } from "@/lib/nutrition/menu-adjust";
import { loadAdditionFoods, loadFoods } from "@/server/foods";
import { getCurrentMenu, saveMenu } from "@/server/menus";
import { getTargets } from "@/server/targets";

export type Suggestion = {
  current: Menu;
  adjustment: Adjustment;
  foods: FoodIndex;
  targets: Targets;
};

/** The saved menu adjusted to the person's targets (docs/escopo.md 5.3), or null without menu or profile. */
export async function computeSuggestion(
  userId: string,
  override?: Targets,
): Promise<Suggestion | null> {
  const [current, saved, additions] = await Promise.all([
    getCurrentMenu(userId),
    getTargets(userId),
    loadAdditionFoods(),
  ]);
  if (!current || !saved) return null;
  const used = await loadFoods(MEALS.flatMap((m) => current.menu[m].map((i) => i.foodId)));
  const foods: FoodIndex = new Map([...used, ...additions].map((f) => [f.id, f]));
  const targets = override ?? { kcal: saved.kcal, proteinG: saved.proteinG };
  return {
    current: current.menu,
    adjustment: adjustMenu({ menu: current.menu, foods, targets, additions }),
    foods,
    targets,
  };
}

/** The person accepted the suggestion: it becomes the active menu (a new version). */
export async function acceptSuggestion(userId: string): Promise<boolean> {
  const suggestion = await computeSuggestion(userId);
  if (!suggestion) return false;
  await saveMenu(userId, suggestion.adjustment.menu);
  return true;
}
