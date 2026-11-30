import { and, desc, eq, gte, isNotNull, lte } from "drizzle-orm";
import { db } from "@/db";
import { bodyMeasurement } from "@/db/schema";
import { todayInSaoPaulo } from "@/lib/profile/age";
import { isMonday, weekStartOf } from "@/lib/progress/week";

export type WeighInState = { needWeight: boolean; needWaist: boolean };

/**
 * What the "Peso de hoje" card asks for: the weight every day, the waist on Mondays
 * (docs/escopo.md 6.1). If the Monday measurement was missed, the waist is asked again until it
 * is done that week.
 */
export async function getWeighInState(userId: string): Promise<WeighInState> {
  const today = todayInSaoPaulo();
  const [[row], [waistThisWeek]] = await Promise.all([
    db
      .select({ weightKg: bodyMeasurement.weightKg, waistCm: bodyMeasurement.waistCm })
      .from(bodyMeasurement)
      .where(and(eq(bodyMeasurement.userId, userId), eq(bodyMeasurement.date, today)))
      .limit(1),
    db
      .select({ id: bodyMeasurement.id })
      .from(bodyMeasurement)
      .where(
        and(
          eq(bodyMeasurement.userId, userId),
          gte(bodyMeasurement.date, weekStartOf(today)),
          lte(bodyMeasurement.date, today),
          isNotNull(bodyMeasurement.waistCm),
        ),
      )
      .limit(1),
  ]);
  const needWaist = row?.waistCm == null && (isMonday(today) || !waistThisWeek);
  return { needWeight: row === undefined, needWaist };
}

/**
 * Saves the weight and/or waist of a day (today by default; the Medidas section also fixes past
 * days). A waist alone needs a weight to exist for that day.
 */
export async function saveWeighIn(
  userId: string,
  input: { weightKg?: number; waistCm?: number },
  date: string = todayInSaoPaulo(),
): Promise<"ok" | "needs_weight"> {
  const [existing] = await db
    .select({ id: bodyMeasurement.id })
    .from(bodyMeasurement)
    .where(and(eq(bodyMeasurement.userId, userId), eq(bodyMeasurement.date, date)))
    .limit(1);
  if (existing) {
    await db
      .update(bodyMeasurement)
      .set({
        ...(input.weightKg !== undefined ? { weightKg: input.weightKg } : {}),
        ...(input.waistCm !== undefined ? { waistCm: input.waistCm } : {}),
      })
      .where(eq(bodyMeasurement.id, existing.id));
    return "ok";
  }
  if (input.weightKg === undefined) return "needs_weight";
  await db
    .insert(bodyMeasurement)
    .values({
      id: crypto.randomUUID(),
      userId,
      date,
      weightKg: input.weightKg,
      waistCm: input.waistCm ?? null,
    })
    .onConflictDoNothing();
  return "ok";
}

export type MeasurementRow = { date: string; weightKg: number; waistCm: number | null };

/** The latest registered days, newest first (uses the (user_id, date) index). */
export async function listRecentMeasurements(
  userId: string,
  limit = 14,
): Promise<MeasurementRow[]> {
  return db
    .select({
      date: bodyMeasurement.date,
      weightKg: bodyMeasurement.weightKg,
      waistCm: bodyMeasurement.waistCm,
    })
    .from(bodyMeasurement)
    .where(eq(bodyMeasurement.userId, userId))
    .orderBy(desc(bodyMeasurement.date))
    .limit(limit);
}
