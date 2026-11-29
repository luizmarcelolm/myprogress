// Foods, household measures and meals (docs/escopo.md 5.2 and 5.3).

export const FOOD_GROUPS = [
  "protein",
  "carb",
  "fruit",
  "dairy",
  "vegetable",
  "fat",
  "pulse",
  "other",
] as const;
export type FoodGroup = (typeof FOOD_GROUPS)[number];

export const GROUP_LABELS: Record<FoodGroup, string> = {
  protein: "Proteína",
  carb: "Carboidrato",
  fruit: "Fruta",
  dairy: "Laticínio",
  vegetable: "Legume e verdura",
  fat: "Gordura",
  pulse: "Feijão e lentilha",
  other: "Outros",
};

/** Groups that accept a swap for an equivalent (docs/escopo.md 5.4). */
export const SWAPPABLE_GROUPS: readonly FoodGroup[] = ["protein", "carb", "fruit", "dairy"];

export const MEALS = ["breakfast", "lunch", "snack", "dinner"] as const;
export type MealKey = (typeof MEALS)[number];

export const MEAL_LABELS: Record<MealKey, string> = {
  breakfast: "Café da manhã",
  lunch: "Almoço",
  snack: "Lanche",
  dinner: "Jantar",
};

/** Used in sentences: "+1 ovo no café da manhã". */
export const MEAL_PLACES: Record<MealKey, string> = {
  breakfast: "no café da manhã",
  lunch: "no almoço",
  snack: "no lanche",
  dinner: "no jantar",
};

export type Measure = {
  id: string;
  labelOne: string;
  labelMany: string;
  /** Sentence forms when the measure is the food itself ("ovo cozido" / "ovos cozidos"). */
  phraseOne?: string | null;
  phraseMany?: string | null;
  grams: number;
};

export type Food = {
  id: string;
  slug: string;
  name: string;
  group: FoodGroup;
  kcal100: number;
  protein100: number;
  carb100: number;
  fat100: number;
  proteinSource: boolean;
  isCommon: boolean;
  /** Most of this food in one meal, in grams (keeps the menu realistic). */
  maxPerMealG: number | null;
  /** The first measure is the default one. */
  measures: Measure[];
};

export type FoodIndex = ReadonlyMap<string, Food>;

export type MenuItem = { foodId: string; measureId: string; quantity: number };
export type Menu = Record<MealKey, MenuItem[]>;

export const emptyMenu = (): Menu => ({ breakfast: [], lunch: [], snack: [], dinner: [] });

export type Totals = { kcal: number; protein: number };

export function findMeasure(food: Food, measureId: string): Measure {
  const measure = food.measures.find((m) => m.id === measureId);
  if (!measure) throw new Error(`Measure ${measureId} not found in ${food.slug}`);
  return measure;
}

function foodOf(index: FoodIndex, item: MenuItem): Food {
  const food = index.get(item.foodId);
  if (!food) throw new Error(`Food ${item.foodId} not found`);
  return food;
}

/** Household measure -> grams (IBGE). */
export function itemGrams(item: MenuItem, index: FoodIndex): number {
  const food = foodOf(index, item);
  return findMeasure(food, item.measureId).grams * item.quantity;
}

/** Grams -> calories and protein (TACO). */
export function itemTotals(item: MenuItem, index: FoodIndex): Totals {
  const food = foodOf(index, item);
  const grams = itemGrams(item, index);
  return { kcal: (food.kcal100 * grams) / 100, protein: (food.protein100 * grams) / 100 };
}

export function sumTotals(items: readonly MenuItem[], index: FoodIndex): Totals {
  return items.reduce<Totals>(
    (sum, item) => {
      const t = itemTotals(item, index);
      return { kcal: sum.kcal + t.kcal, protein: sum.protein + t.protein };
    },
    { kcal: 0, protein: 0 },
  );
}

export function dayTotals(menu: Menu, index: FoodIndex): Totals {
  return sumTotals(
    MEALS.flatMap((meal) => menu[meal]),
    index,
  );
}

/** "2 ovos cozidos", "4 colheres de sopa de arroz branco cozido", "1 fatia de pão de forma". */
export function describePortion(food: Food, measure: Measure, quantity: number): string {
  const many = quantity !== 1;
  const phrase = many ? measure.phraseMany : measure.phraseOne;
  if (phrase) return `${quantity} ${phrase}`;
  const label = many ? measure.labelMany : measure.labelOne;
  return `${quantity} ${label} de ${food.name.toLowerCase()}`;
}

export function describeItem(item: MenuItem, index: FoodIndex): string {
  const food = foodOf(index, item);
  return describePortion(food, findMeasure(food, item.measureId), item.quantity);
}
