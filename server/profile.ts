import { and, desc, eq, isNotNull } from "drizzle-orm";
import { db, dbTx } from "@/db";
import { bodyMeasurement, profile } from "@/db/schema";
import { todayInSaoPaulo } from "@/lib/profile/age";
import type { ProfileInput } from "@/lib/schemas/profile";

/** Cheap check used to send people without a profile to the first-time setup. */
export async function hasProfile(userId: string): Promise<boolean> {
  const rows = await db
    .select({ id: profile.id })
    .from(profile)
    .where(eq(profile.userId, userId))
    .limit(1);
  return rows.length > 0;
}

/** The saved profile as the form sees it (latest weight and waist come from measurements). */
export async function getProfileInput(userId: string): Promise<ProfileInput | null> {
  const [rows, weights, waists] = await Promise.all([
    db
      .select({
        sex: profile.sex,
        birthDate: profile.birthDate,
        heightCm: profile.heightCm,
        activityFactor: profile.activityFactor,
        goal: profile.goal,
        trainingDays: profile.trainingDays,
        minutesPerSession: profile.minutesPerSession,
        restrictions: profile.restrictions,
      })
      .from(profile)
      .where(eq(profile.userId, userId))
      .limit(1),
    db
      .select({ weightKg: bodyMeasurement.weightKg })
      .from(bodyMeasurement)
      .where(eq(bodyMeasurement.userId, userId))
      .orderBy(desc(bodyMeasurement.date))
      .limit(1),
    db
      .select({ waistCm: bodyMeasurement.waistCm })
      .from(bodyMeasurement)
      .where(and(eq(bodyMeasurement.userId, userId), isNotNull(bodyMeasurement.waistCm)))
      .orderBy(desc(bodyMeasurement.date))
      .limit(1),
  ]);
  const row = rows[0];
  const weightKg = weights[0]?.weightKg;
  const waistCm = waists[0]?.waistCm;
  if (!row || weightKg === undefined || waistCm === undefined || waistCm === null) return null;
  return {
    ...row,
    trainingDays: row.trainingDays as ProfileInput["trainingDays"],
    weightKg,
    waistCm,
  };
}

/** Saves the profile and today's weight and waist in one transaction. */
export async function saveProfile(userId: string, input: ProfileInput): Promise<void> {
  const values = {
    sex: input.sex,
    birthDate: input.birthDate,
    heightCm: input.heightCm,
    activityFactor: input.activityFactor,
    goal: input.goal,
    trainingDays: input.trainingDays,
    minutesPerSession: input.minutesPerSession,
    restrictions: input.restrictions,
  };
  await dbTx.transaction(async (tx) => {
    await tx
      .insert(profile)
      .values({ id: crypto.randomUUID(), userId, ...values })
      .onConflictDoUpdate({ target: profile.userId, set: { ...values, updatedAt: new Date() } });
    await tx
      .insert(bodyMeasurement)
      .values({
        id: crypto.randomUUID(),
        userId,
        date: todayInSaoPaulo(),
        weightKg: input.weightKg,
        waistCm: input.waistCm,
      })
      .onConflictDoUpdate({
        target: [bodyMeasurement.userId, bodyMeasurement.date],
        set: { weightKg: input.weightKg, waistCm: input.waistCm },
      });
  });
}
