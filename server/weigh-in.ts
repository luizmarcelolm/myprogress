import { and, desc, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { bodyMeasurement } from "@/db/schema";
import { todayInSaoPaulo } from "@/lib/profile/age";
import { isSunday, lastSunday } from "@/lib/progress/week";

export type WeighInState = {
  needWeight: boolean;
  needWaist: boolean;
  /** Today is not Sunday: the weigh-in of the last Sunday was missed. */
  late: boolean;
};

/**
 * What the "Pesagem da semana" card asks for. Weight and waist are measured together once a
 * week, on Sunday (docs/escopo.md 6.1). Nothing is asked once there is a measurement since the
 * last Sunday; if Sunday was missed, the card keeps showing on the following days until it is done.
 */
export async function getWeighInState(userId: string): Promise<WeighInState> {
  const today = todayInSaoPaulo();
  const rows = await db
    .select({ waistCm: bodyMeasurement.waistCm })
    .from(bodyMeasurement)
    .where(
      and(
        eq(bodyMeasurement.userId, userId),
        gte(bodyMeasurement.date, lastSunday(today)),
        lte(bodyMeasurement.date, today),
      ),
    );
  return {
    needWeight: rows.length === 0,
    needWaist: !rows.some((row) => row.waistCm !== null),
    late: !isSunday(today),
  };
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
  if (input.weightKg === undefined) {
    // The weight was saved earlier this week (on the Sunday): the waist goes with it.
    const today = todayInSaoPaulo();
    if (date === today && input.waistCm !== undefined) {
      const [sinceSunday] = await db
        .select({ id: bodyMeasurement.id })
        .from(bodyMeasurement)
        .where(
          and(
            eq(bodyMeasurement.userId, userId),
            gte(bodyMeasurement.date, lastSunday(today)),
            lte(bodyMeasurement.date, today),
          ),
        )
        .orderBy(desc(bodyMeasurement.date))
        .limit(1);
      if (sinceSunday) {
        await db
          .update(bodyMeasurement)
          .set({ waistCm: input.waistCm })
          .where(eq(bodyMeasurement.id, sinceSunday.id));
        return "ok";
      }
    }
    return "needs_weight";
  }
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
