import { asc, eq, max, and, inArray } from "drizzle-orm";
import { db } from "@/db";
import { householdMeasure, mealItem, mealTemplate } from "@/db/schema";
import { MEALS, emptyMenu, type Menu, type MenuItem } from "@/lib/nutrition/foods";

export class MenuInvalidError extends Error {}

/** Every measure must exist and belong to the food it is paired with. */
export async function assertItemsValid(items: readonly MenuItem[]): Promise<void> {
  if (items.length === 0) return;
  const measureIds = [...new Set(items.map((i) => i.measureId))];
  const rows = await db
    .select({ id: householdMeasure.id, foodId: householdMeasure.foodId })
    .from(householdMeasure)
    .where(inArray(householdMeasure.id, measureIds));
  const owner = new Map(rows.map((r) => [r.id, r.foodId]));
  for (const item of items) {
    if (owner.get(item.measureId) !== item.foodId) throw new MenuInvalidError();
  }
}

async function latestVersion(userId: string): Promise<number | null> {
  const [row] = await db
    .select({ version: max(mealTemplate.version) })
    .from(mealTemplate)
    .where(eq(mealTemplate.userId, userId));
  return row?.version ?? null;
}

/** The person's active menu (highest version), or null if none was saved yet. */
export async function getCurrentMenu(
  userId: string,
): Promise<{ menu: Menu; version: number } | null> {
  const version = await latestVersion(userId);
  if (version === null) return null;
  const rows = await db
    .select({
      meal: mealTemplate.meal,
      foodId: mealItem.foodId,
      measureId: mealItem.measureId,
      quantity: mealItem.quantity,
    })
    .from(mealTemplate)
    .leftJoin(mealItem, eq(mealItem.mealTemplateId, mealTemplate.id))
    .where(and(eq(mealTemplate.userId, userId), eq(mealTemplate.version, version)))
    .orderBy(asc(mealItem.position));
  const menu = emptyMenu();
  for (const row of rows) {
    if (row.foodId && row.measureId && row.quantity) {
      menu[row.meal].push({ foodId: row.foodId, measureId: row.measureId, quantity: row.quantity });
    }
  }
  return { menu, version };
}

export async function hasMenu(userId: string): Promise<boolean> {
  return (await latestVersion(userId)) !== null;
}

/** Saves the menu as a new version (older versions stay as history). Returns the version. */
export async function saveMenu(userId: string, menu: Menu): Promise<number> {
  await assertItemsValid(MEALS.flatMap((meal) => menu[meal]));
  const version = ((await latestVersion(userId)) ?? 0) + 1;
  const templates = MEALS.map((meal) => ({ id: crypto.randomUUID(), userId, meal, version }));
  const items = templates.flatMap((template) =>
    menu[template.meal].map((item, position) => ({
      id: crypto.randomUUID(),
      mealTemplateId: template.id,
      foodId: item.foodId,
      measureId: item.measureId,
      quantity: item.quantity,
      position,
    })),
  );
  await db.batch([
    db.insert(mealTemplate).values(templates),
    ...(items.length > 0 ? [db.insert(mealItem).values(items)] : []),
  ]);
  return version;
}
