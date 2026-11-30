import { and, desc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { bodyMeasurement, mealLog, nutritionTarget, profile, weeklyReport } from "@/db/schema";
import { todayInSaoPaulo } from "@/lib/profile/age";
import { addDays, lastCompletedWeekStart, sundayOf } from "@/lib/progress/week";
import { seedFinishedWorkout } from "./workout-helpers";

/** Mondays of [two weeks ago, last week, the week the report is about]: the report covers the last completed week. */
export function reportWeeks() {
  const reported = lastCompletedWeekStart(todayInSaoPaulo());
  return [addDays(reported, -14), addDays(reported, -7), reported] as const;
}

/** The person has been using the app for a while (reports only cover weeks they were part of). */
export async function backdateProfile(userId: string, daysAgo = 40) {
  await db
    .update(profile)
    .set({ createdAt: new Date(Date.now() - daysAgo * 86_400_000) })
    .where(eq(profile.userId, userId));
}

/**
 * The weekly weigh-in: weight and waist on the Sunday of that week (docs/escopo.md 6.1). Without
 * `weight` the person did not weigh in that week.
 */
export async function seedWeek(
  userId: string,
  weekStart: string,
  data: { weight?: number; waist?: number },
) {
  if (data.weight === undefined) return;
  await db
    .insert(bodyMeasurement)
    .values({
      id: crypto.randomUUID(),
      userId,
      date: sundayOf(weekStart),
      weightKg: data.weight,
      waistCm: data.waist ?? null,
    })
    .onConflictDoNothing();
}

/** `count` meals marked as eaten in that week (spread over the days, 4 per day at most). */
export async function seedMealsDone(userId: string, weekStart: string, count: number) {
  const meals = ["breakfast", "lunch", "snack", "dinner"] as const;
  const rows = Array.from({ length: count }, (_, i) => ({
    id: crypto.randomUUID(),
    userId,
    date: addDays(weekStart, Math.floor(i / 4)),
    meal: meals[i % 4] as (typeof meals)[number],
    status: "done" as const,
  }));
  if (rows.length > 0) await db.insert(mealLog).values(rows);
}

/** A finished Superior workout in the middle of that week (Wednesday, noon in Sao Paulo). */
export async function seedLiftsInWeek(
  userId: string,
  weekStart: string,
  sets: Record<string, { reps: number; weightKg: number }[]>,
) {
  const at = new Date(`${addDays(weekStart, 2)}T15:00:00Z`);
  await seedFinishedWorkout(userId, { dayOrder: 1, at, sets });
}

export async function deleteTodayMeasurement(userId: string) {
  await db
    .delete(bodyMeasurement)
    .where(and(eq(bodyMeasurement.userId, userId), eq(bodyMeasurement.date, todayInSaoPaulo())));
}

export async function todayMeasurement(userId: string) {
  const [row] = await db
    .select()
    .from(bodyMeasurement)
    .where(and(eq(bodyMeasurement.userId, userId), gte(bodyMeasurement.date, todayInSaoPaulo())));
  return row;
}

export async function latestTarget(userId: string) {
  const [row] = await db
    .select()
    .from(nutritionTarget)
    .where(eq(nutritionTarget.userId, userId))
    .orderBy(desc(nutritionTarget.validFrom), desc(nutritionTarget.createdAt))
    .limit(1);
  return row;
}

export async function reportsOf(userId: string) {
  return db.select().from(weeklyReport).where(eq(weeklyReport.userId, userId));
}

/** The measurement of a given day, if any. */
export async function measurementOn(userId: string, date: string) {
  const [row] = await db
    .select()
    .from(bodyMeasurement)
    .where(and(eq(bodyMeasurement.userId, userId), eq(bodyMeasurement.date, date)));
  return row;
}

/** A weigh-in saved on a given day (the Sunday one, or one missed and registered later). */
export async function seedMeasurement(
  userId: string,
  date: string,
  data: { weightKg: number; waistCm?: number },
) {
  await db
    .insert(bodyMeasurement)
    .values({
      id: crypto.randomUUID(),
      userId,
      date,
      weightKg: data.weightKg,
      waistCm: data.waistCm ?? null,
    })
    .onConflictDoNothing();
}
