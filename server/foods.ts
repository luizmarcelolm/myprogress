import { and, asc, desc, eq, ilike, inArray } from "drizzle-orm";
import { db } from "@/db";
import { food, householdMeasure } from "@/db/schema";
import { ADDITION_SLUGS } from "@/lib/nutrition/additions";
import type { Food } from "@/lib/nutrition/foods";
import { normalizeSearch } from "@/lib/nutrition/normalize";

type FoodRow = typeof food.$inferSelect;

/** Attaches the household measures (default first) to food rows, in two queries total. */
async function withMeasures(rows: FoodRow[]): Promise<Food[]> {
  if (rows.length === 0) return [];
  const measures = await db
    .select()
    .from(householdMeasure)
    .where(
      inArray(
        householdMeasure.foodId,
        rows.map((r) => r.id),
      ),
    )
    .orderBy(asc(householdMeasure.sort));
  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    group: r.group,
    kcal100: r.kcal100,
    protein100: r.protein100,
    carb100: r.carb100,
    fat100: r.fat100,
    proteinSource: r.proteinSource,
    isCommon: r.isCommon,
    maxPerMealG: r.maxPerMealG,
    measures: measures
      .filter((m) => m.foodId === r.id)
      .map((m) => ({
        id: m.id,
        labelOne: m.labelOne,
        labelMany: m.labelMany,
        phraseOne: m.phraseOne,
        phraseMany: m.phraseMany,
        grams: m.grams,
      })),
  }));
}

export async function loadFoods(ids: readonly string[]): Promise<Food[]> {
  if (ids.length === 0) return [];
  return withMeasures(
    await db
      .select()
      .from(food)
      .where(inArray(food.id, [...new Set(ids)])),
  );
}

/** The "most common foods" shown as buttons when building a meal. */
export async function loadCommonFoods(): Promise<Food[]> {
  return withMeasures(
    await db
      .select()
      .from(food)
      .where(eq(food.isCommon, true))
      .orderBy(asc(food.group), asc(food.name)),
  );
}

/** The short list of step 2 of the adjustment, in order of preference. */
export async function loadAdditionFoods(): Promise<Food[]> {
  const found = await withMeasures(
    await db
      .select()
      .from(food)
      .where(inArray(food.slug, [...ADDITION_SLUGS])),
  );
  return ADDITION_SLUGS.flatMap((slug) => found.find((f) => f.slug === slug) ?? []);
}

/** Search by name, ignoring case and accents. Everyday foods come first. */
export async function searchFoods(
  query: string,
  group?: Food["group"],
  limit = 12,
): Promise<Food[]> {
  const needle = normalizeSearch(query).replaceAll("%", "").replaceAll("_", "");
  if (needle.length < 2) return [];
  const rows = await db
    .select()
    .from(food)
    .where(and(ilike(food.nameSearch, `%${needle}%`), group ? eq(food.group, group) : undefined))
    .orderBy(desc(food.isCurated), asc(food.nameSearch))
    .limit(limit);
  return withMeasures(rows);
}
