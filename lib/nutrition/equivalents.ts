import {
  SWAPPABLE_GROUPS,
  findMeasure,
  itemTotals,
  type Food,
  type FoodIndex,
  type MenuItem,
} from "./foods";

/** Foods that can replace this one: same group, among the groups that accept swaps (5.4). */
export function canSwap(food: Food): boolean {
  return SWAPPABLE_GROUPS.includes(food.group);
}

export function isEquivalentGroup(a: Food, b: Food): boolean {
  return a.id !== b.id && a.group === b.group && canSwap(a);
}

/**
 * Replaces `item` with `replacement` keeping the calories about the same: picks the household
 * measure and the whole number of them (at least 1) that lands closest to the original calories.
 */
export function swapForEquivalent(item: MenuItem, index: FoodIndex, replacement: Food): MenuItem {
  const target = itemTotals(item, index).kcal;
  let best: MenuItem | null = null;
  let bestError = Number.POSITIVE_INFINITY;
  for (const measure of replacement.measures) {
    const unitKcal = (replacement.kcal100 * measure.grams) / 100;
    const quantity = Math.max(1, Math.round(target / Math.max(unitKcal, 0.01)));
    const error = Math.abs(quantity * unitKcal - target);
    if (error < bestError) {
      bestError = error;
      best = { foodId: replacement.id, measureId: measure.id, quantity };
    }
  }
  if (!best) throw new Error(`${replacement.slug} has no measures`);
  findMeasure(replacement, best.measureId);
  return best;
}
