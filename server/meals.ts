import { and, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { mealLog } from "@/db/schema";
import { todayInSaoPaulo } from "@/lib/profile/age";
import { MEALS, type Food, type MealKey, type MenuItem } from "@/lib/nutrition/foods";
import { loadFoods } from "@/server/foods";
import { assertItemsValid, getCurrentMenu } from "@/server/menus";

/** "pending" until the person taps it (docs/escopo.md 5.5); "Alterei" does not change this. */
export type MealStatus = "pending" | "done";
export type TodayMeal = {
  meal: MealKey;
  /** The foods of the meal: the menu, or the person's own version after "Alterei". */
  items: MenuItem[];
  /** The menu's version, to compare against. */
  planned: MenuItem[];
  status: MealStatus;
  /** The foods or portions were changed with "Alterei" (the meal may or may not be eaten yet). */
  altered: boolean;
};

/** Today's meals with their status and every food involved, in two rounds of queries. */
export async function getTodayMeals(
  userId: string,
): Promise<{ meals: TodayMeal[]; foods: Food[] } | null> {
  const [current, logs] = await Promise.all([
    getCurrentMenu(userId),
    db
      .select({ meal: mealLog.meal, status: mealLog.status, items: mealLog.itemsOverride })
      .from(mealLog)
      .where(and(eq(mealLog.userId, userId), eq(mealLog.date, todayInSaoPaulo()))),
  ]);
  if (!current) return null;
  const meals = MEALS.map((meal): TodayMeal => {
    const log = logs.find((l) => l.meal === meal);
    const planned = current.menu[meal];
    return {
      meal,
      planned,
      items: log?.items ?? planned,
      status: log?.status === "done" ? "done" : "pending",
      altered: log?.items != null,
    };
  });
  const foods = await loadFoods(
    meals.flatMap((m) => [...m.items, ...m.planned].map((i) => i.foodId)),
  );
  return { meals, foods };
}

const today = () => todayInSaoPaulo();

/** "Comi": the meal was eaten. Foods changed earlier with "Alterei" are kept. */
export async function markMealDone(userId: string, meal: MealKey): Promise<void> {
  await db
    .insert(mealLog)
    .values({ id: crypto.randomUUID(), userId, date: today(), meal, status: "done" })
    .onConflictDoUpdate({
      target: [mealLog.userId, mealLog.date, mealLog.meal],
      set: { status: "done" },
    });
}

/**
 * "Alterei": other foods or portions for this meal. It does not mark the meal as eaten: a
 * meal not eaten yet stays pending, one already marked "Comi" stays eaten.
 */
export async function saveMealChange(
  userId: string,
  meal: MealKey,
  items: MenuItem[],
): Promise<void> {
  await assertItemsValid(items);
  await db
    .insert(mealLog)
    .values({
      id: crypto.randomUUID(),
      userId,
      date: today(),
      meal,
      status: "changed",
      itemsOverride: items,
    })
    .onConflictDoUpdate({
      target: [mealLog.userId, mealLog.date, mealLog.meal],
      set: {
        itemsOverride: items,
        status: sql`case when ${mealLog.status} = 'done' then 'done' else 'changed' end`,
      },
    });
}

/** Undo "Comi": back to not eaten. A meal changed with "Alterei" keeps its foods. */
export async function clearMealLog(userId: string, meal: MealKey): Promise<void> {
  const mine = and(eq(mealLog.userId, userId), eq(mealLog.date, today()), eq(mealLog.meal, meal));
  await db.batch([
    db
      .update(mealLog)
      .set({ status: "changed" })
      .where(and(mine, isNotNull(mealLog.itemsOverride))),
    db.delete(mealLog).where(and(mine, isNull(mealLog.itemsOverride))),
  ]);
}
