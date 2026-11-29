import { sql } from "drizzle-orm";
import { db } from "@/db";
import { food, householdMeasure } from "@/db/schema";
import { normalizeSearch } from "@/lib/nutrition/normalize";
import curated from "./data/foods.json";
import tacoRest from "./data/taco-all.json";

type FoodRow = typeof food.$inferInsert;
type MeasureRow = typeof householdMeasure.$inferInsert;

const GENERIC_MEASURE = { labelOne: "porção de 10 g", labelMany: "porções de 10 g", grams: 10 };

/**
 * Writes the foods to the database: ~70 curated everyday foods (TACO 4 values, IBGE POF measures;
 * milk and kefir from USDA) and every other TACO food, so the search finds them (they get a
 * generic "10 g" measure). Safe to run again: foods are matched by slug and keep their ids.
 */
export async function seedFoodRows(): Promise<{ curated: number; others: number }> {
  const foods: FoodRow[] = [];
  const measures: { foodSlug: string; row: Omit<MeasureRow, "id" | "foodId"> }[] = [];

  for (const f of curated) {
    foods.push({
      id: crypto.randomUUID(),
      slug: f.slug,
      name: f.name,
      nameSearch: normalizeSearch(f.name),
      source: f.source as "taco" | "usda",
      sourceCode: f.sourceCode,
      kcal100: f.kcal,
      protein100: f.protein,
      carb100: f.carb,
      fat100: f.fat,
      group: f.group as FoodRow["group"],
      proteinSource: f.proteinSource,
      isCommon: f.isCommon,
      isCurated: true,
      maxPerMealG: f.maxPerMealG,
    });
    f.measures.forEach((m, sort) =>
      measures.push({
        foodSlug: f.slug,
        row: {
          labelOne: m.labelOne,
          labelMany: m.labelMany,
          phraseOne: m.phraseOne,
          phraseMany: m.phraseMany,
          grams: m.grams,
          sort,
        },
      }),
    );
  }

  for (const f of tacoRest) {
    const slug = `taco-${f.code}`;
    foods.push({
      id: crypto.randomUUID(),
      slug,
      name: f.name,
      nameSearch: normalizeSearch(f.name),
      source: "taco",
      sourceCode: String(f.code),
      kcal100: f.kcal,
      protein100: f.protein,
      carb100: f.carb,
      fat100: f.fat,
      group: f.group as FoodRow["group"],
      proteinSource: f.protein >= 10,
      isCommon: false,
      isCurated: false,
      maxPerMealG: null,
    });
    measures.push({ foodSlug: slug, row: { ...GENERIC_MEASURE, sort: 0 } });
  }

  // Keep the existing id on conflict: menus point to it.
  await db
    .insert(food)
    .values(foods)
    .onConflictDoUpdate({
      target: food.slug,
      set: {
        name: sql`excluded.name`,
        nameSearch: sql`excluded.name_search`,
        source: sql`excluded.source`,
        sourceCode: sql`excluded.source_code`,
        kcal100: sql`excluded.kcal_100g`,
        protein100: sql`excluded.protein_100g`,
        carb100: sql`excluded.carb_100g`,
        fat100: sql`excluded.fat_100g`,
        group: sql`excluded."group"`,
        proteinSource: sql`excluded.protein_source`,
        isCommon: sql`excluded.is_common`,
        isCurated: sql`excluded.is_curated`,
        maxPerMealG: sql`excluded.max_per_meal_g`,
      },
    });

  const ids = new Map(
    (await db.select({ id: food.id, slug: food.slug }).from(food)).map((r) => [r.slug, r.id]),
  );
  const measureRows: MeasureRow[] = measures.map(({ foodSlug, row }) => ({
    id: crypto.randomUUID(),
    foodId: ids.get(foodSlug) as string,
    ...row,
  }));
  await db
    .insert(householdMeasure)
    .values(measureRows)
    .onConflictDoUpdate({
      target: [householdMeasure.foodId, householdMeasure.sort],
      set: {
        labelOne: sql`excluded.label_one`,
        labelMany: sql`excluded.label_many`,
        phraseOne: sql`excluded.phrase_one`,
        phraseMany: sql`excluded.phrase_many`,
        grams: sql`excluded.grams`,
      },
    });
  return { curated: curated.length, others: tacoRest.length };
}
