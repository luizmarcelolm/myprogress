import seedFoods from "../../db/seed/data/foods.json";
import { ADDITION_SLUGS } from "./additions";
import type { Food, FoodGroup, FoodIndex, Menu } from "./foods";

/** The curated seed foods as the app sees them, with ids made from slugs (for tests and scripts). */
export function seedFoodIndex(): FoodIndex {
  const foods: Food[] = seedFoods.map((s) => ({
    id: s.slug,
    slug: s.slug,
    name: s.name,
    group: s.group as FoodGroup,
    kcal100: s.kcal,
    protein100: s.protein,
    carb100: s.carb,
    fat100: s.fat,
    proteinSource: s.proteinSource,
    isCommon: s.isCommon,
    maxPerMealG: s.maxPerMealG,
    measures: s.measures.map((m, i) => ({
      id: `${s.slug}:${i}`,
      labelOne: m.labelOne,
      labelMany: m.labelMany,
      phraseOne: m.phraseOne,
      phraseMany: m.phraseMany,
      grams: m.grams,
    })),
  }));
  return new Map(foods.map((f) => [f.id, f]));
}

/** An item by food slug and measure position. */
export const item = (slug: string, quantity: number, measure = 0) => ({
  foodId: slug,
  measureId: `${slug}:${measure}`,
  quantity,
});

export function additionFoods(index: FoodIndex): Food[] {
  return ADDITION_SLUGS.flatMap((slug) => index.get(slug) ?? []);
}

/** The owner's breakfast (1 ovo, 1 pão de forma, 1 fruta, café com leite) plus a plain rest of the day. */
export function ownerDay(): Menu {
  return {
    breakfast: [
      item("ovo-cozido", 1),
      item("pao-de-forma", 1),
      item("banana-prata", 1),
      item("cafe", 1),
      item("leite-integral", 1),
    ],
    lunch: [
      item("arroz-branco", 4),
      item("feijao-carioca", 1),
      item("frango-file-grelhado", 1),
      item("alface", 4),
    ],
    snack: [item("iogurte-natural", 1), item("maca", 1)],
    dinner: [item("arroz-branco", 3), item("feijao-carioca", 1), item("carne-patinho-grelhado", 1)],
  };
}

/** A day with little protein: the owner's breakfast, light lunch and dinner. */
export function lowProteinDay(): Menu {
  return {
    breakfast: [
      item("ovo-cozido", 1),
      item("pao-de-forma", 1),
      item("banana-prata", 1),
      item("cafe", 1),
      item("leite-integral", 1),
    ],
    lunch: [item("arroz-branco", 4), item("feijao-carioca", 1), item("frango-file-grelhado", 1, 1)],
    snack: [item("banana-prata", 1), item("iogurte-natural", 1)],
    dinner: [item("arroz-branco", 3), item("feijao-carioca", 1), item("ovo-frito", 1)],
  };
}
