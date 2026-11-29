// Menu adjustment (docs/escopo.md 5.3): keep what the person already eats and only change portions.
import {
  MEALS,
  MEAL_PLACES,
  dayTotals,
  describePortion,
  findMeasure,
  itemGrams,
  itemTotals,
  sumTotals,
  type Food,
  type FoodIndex,
  type MealKey,
  type Menu,
  type MenuItem,
  type Totals,
} from "./foods";

/** Calories within +-5% of the target; protein at most 5 g below it (docs/escopo.md 5.3). */
export const KCAL_TOLERANCE = 0.05;
export const PROTEIN_TOLERANCE_G = 5;
/**
 * Convention (not in the scope): calories are only moved by changing a carbohydrate or fruit
 * portion, never beyond twice what the person registered, so the menu stays realistic.
 */
export const MAX_CARB_MULTIPLIER = 2;
/** Fallback limit for a protein food with no limit of its own: 200 g in one meal. */
export const DEFAULT_MAX_PER_MEAL_G = 200;
const MAX_STEPS = 200;

export type Change = {
  meal: MealKey;
  foodId: string;
  measureId: string;
  /** Whole measures added (positive) or removed (negative). */
  delta: number;
  kind: "protein" | "addition" | "calories";
};

export type Adjustment = {
  menu: Menu;
  changes: Change[];
  before: Totals;
  after: Totals;
  proteinMet: boolean;
  caloriesMet: boolean;
};

export type Targets = { kcal: number; proteinG: number };

const proteinOk = (t: Totals, targets: Targets) =>
  t.protein >= targets.proteinG - PROTEIN_TOLERANCE_G;
const kcalOk = (t: Totals, targets: Targets) =>
  Math.abs(t.kcal - targets.kcal) <= targets.kcal * KCAL_TOLERANCE;

const cloneMenu = (menu: Menu): Menu => ({
  breakfast: menu.breakfast.map((i) => ({ ...i })),
  lunch: menu.lunch.map((i) => ({ ...i })),
  snack: menu.snack.map((i) => ({ ...i })),
  dinner: menu.dinner.map((i) => ({ ...i })),
});

/** Records a change, merging with an earlier one on the same meal, food and measure. */
function record(changes: Change[], change: Change) {
  const same = changes.find(
    (c) =>
      c.meal === change.meal &&
      c.foodId === change.foodId &&
      c.measureId === change.measureId &&
      c.kind === change.kind,
  );
  if (same) same.delta += change.delta;
  else changes.push({ ...change });
}

const maxGrams = (food: Food) => food.maxPerMealG ?? DEFAULT_MAX_PER_MEAL_G;

/** Step 1: more of the protein foods already in the menu, poorest meal first. */
function raiseProteinFoods(menu: Menu, index: FoodIndex, targets: Targets, changes: Change[]) {
  for (let step = 0; step < MAX_STEPS && !proteinOk(dayTotals(menu, index), targets); step++) {
    const options = MEALS.flatMap((meal) =>
      menu[meal].flatMap((item) => {
        const food = index.get(item.foodId);
        if (!food?.proteinSource) return [];
        const unit = findMeasure(food, item.measureId).grams;
        if (itemGrams(item, index) + unit > maxGrams(food)) return [];
        return [{ meal, item, food }];
      }),
    );
    if (options.length === 0) return;
    const mealProtein = (meal: MealKey) => sumTotals(menu[meal], index).protein;
    const poorest = Math.min(...options.map((o) => mealProtein(o.meal)));
    const inPoorestMeal = options.filter((o) => mealProtein(o.meal) === poorest);
    // Leanest source first: most protein per calorie.
    inPoorestMeal.sort(
      (a, b) => b.food.protein100 / b.food.kcal100 - a.food.protein100 / a.food.kcal100,
    );
    const pick = inPoorestMeal[0];
    if (!pick) return;
    pick.item.quantity += 1;
    record(changes, {
      meal: pick.meal,
      foodId: pick.food.id,
      measureId: pick.item.measureId,
      delta: 1,
      kind: "protein",
    });
  }
}

/** Step 2: still short -> one addition from a short list, in the meal with the least protein. */
function addOneFood(
  menu: Menu,
  index: FoodIndex,
  targets: Targets,
  additions: readonly Food[],
  changes: Change[],
) {
  const totals = dayTotals(menu, index);
  if (proteinOk(totals, targets)) return;
  const need = targets.proteinG - PROTEIN_TOLERANCE_G - totals.protein;
  const meal = [...MEALS].sort(
    (a, b) => sumTotals(menu[a], index).protein - sumTotals(menu[b], index).protein,
  )[0] as MealKey;

  const options = additions.flatMap((food) => {
    const measure = food.measures[0];
    if (!measure) return [];
    const already = menu[meal].find((i) => i.foodId === food.id);
    const roomG = maxGrams(food) - (already ? itemGrams(already, index) : 0);
    const maxUnits = Math.floor(roomG / measure.grams);
    if (maxUnits < 1) return [];
    const proteinPerUnit = (food.protein100 * measure.grams) / 100;
    const kcalPerUnit = (food.kcal100 * measure.grams) / 100;
    const covering = Math.ceil(need / proteinPerUnit);
    const units = Math.min(Math.max(covering, 1), maxUnits);
    return [
      {
        food,
        measure,
        units,
        covers: units * proteinPerUnit >= need,
        kcal: units * kcalPerUnit,
        protein: units * proteinPerUnit,
      },
    ];
  });
  const covering = options.filter((o) => o.covers).sort((a, b) => a.kcal - b.kcal);
  const best = covering[0] ?? options.sort((a, b) => b.protein - a.protein)[0];
  if (!best) return;

  const existing = menu[meal].find(
    (i) => i.foodId === best.food.id && i.measureId === best.measure.id,
  );
  if (existing) existing.quantity += best.units;
  else menu[meal].push({ foodId: best.food.id, measureId: best.measure.id, quantity: best.units });
  record(changes, {
    meal,
    foodId: best.food.id,
    measureId: best.measure.id,
    delta: best.units,
    kind: "addition",
  });
}

/** Step 3: calories outside the tolerance -> whole-measure steps on carbohydrate and fruit portions. */
function moveCalories(
  menu: Menu,
  index: FoodIndex,
  targets: Targets,
  original: Menu,
  changes: Change[],
) {
  const isCarb = (item: MenuItem) => {
    const group = index.get(item.foodId)?.group;
    return group === "carb" || group === "fruit";
  };
  const registered = new Map<string, number>();
  for (const meal of MEALS)
    for (const item of original[meal]) registered.set(`${meal}:${item.foodId}`, item.quantity);

  for (let step = 0; step < MAX_STEPS; step++) {
    const totals = dayTotals(menu, index);
    if (kcalOk(totals, targets)) return;
    const over = totals.kcal > targets.kcal;
    const options = MEALS.flatMap((meal) =>
      menu[meal].filter(isCarb).flatMap((item) => {
        const food = index.get(item.foodId) as Food;
        const unitKcal = (food.kcal100 * findMeasure(food, item.measureId).grams) / 100;
        const cap = (registered.get(`${meal}:${item.foodId}`) ?? 0) * MAX_CARB_MULTIPLIER;
        if (over ? item.quantity <= 1 : item.quantity + 1 > Math.max(cap, 1)) return [];
        return [{ meal, item, unitKcal }];
      }),
    );
    if (options.length === 0) return;
    const gap = Math.abs(totals.kcal - targets.kcal);
    // The step that lands closest to the target; ties go to the larger portion.
    options.sort(
      (a, b) =>
        Math.abs(gap - a.unitKcal) - Math.abs(gap - b.unitKcal) ||
        b.item.quantity - a.item.quantity,
    );
    const pick = options[0];
    if (!pick) return;
    pick.item.quantity += over ? -1 : 1;
    record(changes, {
      meal: pick.meal,
      foodId: pick.item.foodId,
      measureId: pick.item.measureId,
      delta: over ? -1 : 1,
      kind: "calories",
    });
  }
}

/** Runs the three steps of docs/escopo.md 5.3 in order and reports what changed. */
export function adjustMenu(args: {
  menu: Menu;
  foods: FoodIndex;
  targets: Targets;
  /** Short list for step 2, in order of preference. */
  additions: readonly Food[];
}): Adjustment {
  const { foods, targets, additions } = args;
  const menu = cloneMenu(args.menu);
  const changes: Change[] = [];
  const before = dayTotals(args.menu, foods);

  raiseProteinFoods(menu, foods, targets, changes);
  addOneFood(menu, foods, targets, additions, changes);
  moveCalories(menu, foods, targets, args.menu, changes);

  const after = dayTotals(menu, foods);
  return {
    menu,
    changes: changes.filter((c) => c.delta !== 0),
    before,
    after,
    proteinMet: proteinOk(after, targets),
    caloriesMet: kcalOk(after, targets),
  };
}

/** "+1 ovo no café da manhã" / "−1 colher de sopa de arroz branco cozido no almoço". */
export function describeChange(change: Change, index: FoodIndex): string {
  const food = index.get(change.foodId);
  if (!food) return "";
  const measure = findMeasure(food, change.measureId);
  const amount = Math.abs(change.delta);
  const sign = change.delta > 0 ? "+" : "−";
  return `${sign}${describePortion(food, measure, amount)} ${MEAL_PLACES[change.meal]}`;
}

export { itemTotals };
