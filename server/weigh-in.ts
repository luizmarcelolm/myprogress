import { and, eq, gte, isNotNull, lte } from "drizzle-orm";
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

/** Saves today's weight and/or waist. A waist alone needs a weight to exist for the day. */
export async function saveWeighIn(
  userId: string,
  input: { weightKg?: number; waistCm?: number },
): Promise<"ok" | "needs_weight"> {
  const today = todayInSaoPaulo();
  const [existing] = await db
    .select({ id: bodyMeasurement.id })
    .from(bodyMeasurement)
    .where(and(eq(bodyMeasurement.userId, userId), eq(bodyMeasurement.date, today)))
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
      date: today,
      weightKg: input.weightKg,
      waistCm: input.waistCm ?? null,
    })
    .onConflictDoNothing();
  return "ok";
}
