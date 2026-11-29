import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { food, householdMeasure, mealLog } from "@/db/schema";
import type { MealKey } from "@/lib/nutrition/foods";
import { saveMenu } from "@/server/menus";

type Spec = Partial<Record<MealKey, [slug: string, quantity: number, measure?: number][]>>;

/** Saves a menu straight into the database, from food slugs (measure 0 is the default one). */
export async function seedMenu(userId: string, spec: Spec) {
  const slugs = [...new Set(Object.values(spec).flatMap((items) => items.map(([slug]) => slug)))];
  const foods = await db
    .select({ id: food.id, slug: food.slug })
    .from(food)
    .where(inArray(food.slug, slugs));
  const measures = await db
    .select({
      id: householdMeasure.id,
      foodId: householdMeasure.foodId,
      sort: householdMeasure.sort,
    })
    .from(householdMeasure)
    .where(
      inArray(
        householdMeasure.foodId,
        foods.map((f) => f.id),
      ),
    );
  const toItems = (items: Spec[MealKey] = []) =>
    items.map(([slug, quantity, measure = 0]) => {
      const foodRow = foods.find((f) => f.slug === slug);
      const measureRow = measures.find((m) => m.foodId === foodRow?.id && m.sort === measure);
      if (!foodRow || !measureRow) throw new Error(`food or measure not found: ${slug}/${measure}`);
      return { foodId: foodRow.id, measureId: measureRow.id, quantity };
    });
  return saveMenu(userId, {
    breakfast: toItems(spec.breakfast),
    lunch: toItems(spec.lunch),
    snack: toItems(spec.snack),
    dinner: toItems(spec.dinner),
  });
}

/** The owner's breakfast (docs/escopo.md Etapa 5) and a plain rest of the day. */
export const OWNER_MENU: Spec = {
  breakfast: [
    ["ovo-cozido", 1],
    ["pao-de-forma", 1],
    ["banana-prata", 1],
    ["cafe", 1],
    ["leite-integral", 1],
  ],
  lunch: [
    ["arroz-branco", 4],
    ["feijao-carioca", 1],
    ["frango-file-grelhado", 1, 1],
  ],
  snack: [["iogurte-natural", 1]],
  dinner: [
    ["arroz-branco", 3],
    ["ovo-frito", 1],
  ],
};

export async function mealLogRows(userId: string) {
  return db.select().from(mealLog).where(eq(mealLog.userId, userId));
}
