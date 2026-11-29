import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { mealLog, type MealLogItem } from "@/db/schema";
import { todayInSaoPaulo } from "@/lib/profile/age";
import { MEALS, type Food, type MealKey, type MenuItem } from "@/lib/nutrition/foods";
import { loadFoods } from "@/server/foods";
import { assertItemsValid, getCurrentMenu } from "@/server/menus";

export type MealStatus = "pending" | "done" | "changed";
export type TodayMeal = {
  meal: MealKey;
  /** What the person ate (the menu, or their own version after "Alterei"). */
  items: MenuItem[];
  /** The menu's version, to compare against. */
  planned: MenuItem[];
  status: MealStatus;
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
    const status: MealStatus =
      log?.status === "done" ? "done" : log?.status === "changed" ? "changed" : "pending";
    return {
      meal,
      planned,
      items: log?.status === "changed" && log.items ? log.items : planned,
      status,
    };
  });
  const foods = await loadFoods(
    meals.flatMap((m) => [...m.items, ...m.planned].map((i) => i.foodId)),
  );
  return { meals, foods };
}

async function upsertLog(
  userId: string,
  meal: MealKey,
  status: "done" | "changed",
  items: MealLogItem[] | null,
) {
  await db
    .insert(mealLog)
    .values({
      id: crypto.randomUUID(),
      userId,
      date: todayInSaoPaulo(),
      meal,
      status,
      itemsOverride: items,
    })
    .onConflictDoUpdate({
      target: [mealLog.userId, mealLog.date, mealLog.meal],
      set: { status, itemsOverride: items },
    });
}

/** "✓ Comi": the meal was eaten as in the menu. */
export async function markMealDone(userId: string, meal: MealKey): Promise<void> {
  await upsertLog(userId, meal, "done", null);
}

/** "Alterei": the meal was eaten with other foods or portions. */
export async function saveMealChange(
  userId: string,
  meal: MealKey,
  items: MenuItem[],
): Promise<void> {
  await assertItemsValid(items);
  await upsertLog(userId, meal, "changed", items);
}

/** Undo: back to "not eaten yet". */
export async function clearMealLog(userId: string, meal: MealKey): Promise<void> {
  await db
    .delete(mealLog)
    .where(
      and(eq(mealLog.userId, userId), eq(mealLog.date, todayInSaoPaulo()), eq(mealLog.meal, meal)),
    );
}
