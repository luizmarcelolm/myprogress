import { and, desc, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { bodyMeasurement, nutritionTarget, profile } from "@/db/schema";
import { computeTargets, macroTargets } from "@/lib/nutrition/targets";
import { ageOn, todayInSaoPaulo } from "@/lib/profile/age";
import { rebuildPlan } from "@/server/plans";
import type { ProfileInput } from "@/lib/schemas/profile";

export type SetupState = "none" | "equipment" | "done";

/**
 * Where the person is in the first-time setup: no profile yet, profile saved but equipment and
 * summary pending, or finished. One cheap query, used to gate every screen of the app.
 */
export async function getSetupState(userId: string): Promise<SetupState> {
  const [row] = await db
    .select({ completedAt: profile.setupCompletedAt })
    .from(profile)
    .where(eq(profile.userId, userId))
    .limit(1);
  if (!row) return "none";
  return row.completedAt ? "done" : "equipment";
}

/** Builds the plan and closes the setup. */
export async function completeSetup(userId: string): Promise<void> {
  await rebuildPlan(userId);
  await db.update(profile).set({ setupCompletedAt: new Date() }).where(eq(profile.userId, userId));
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

/** Saves the profile and today's weight and waist in one atomic batch. */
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
  // The formula targets for the saved data become the active targets (older ones stay as history).
  const today = todayInSaoPaulo();
  const formula = computeTargets({ ...input, age: ageOn(input.birthDate, today) });
  await db.batch([
    db
      .insert(profile)
      .values({ id: crypto.randomUUID(), userId, ...values })
      .onConflictDoUpdate({ target: profile.userId, set: { ...values, updatedAt: new Date() } }),
    db
      .insert(bodyMeasurement)
      .values({
        id: crypto.randomUUID(),
        userId,
        date: today,
        weightKg: input.weightKg,
        waistCm: input.waistCm,
      })
      .onConflictDoUpdate({
        target: [bodyMeasurement.userId, bodyMeasurement.date],
        set: { weightKg: input.weightKg, waistCm: input.waistCm },
      }),
    db.insert(nutritionTarget).values({
      id: crypto.randomUUID(),
      userId,
      validFrom: today,
      kcal: formula.kcal,
      proteinG: formula.proteinG,
      ...macroTargets(formula.kcal, formula.proteinG),
      reason: "Metas calculadas do perfil",
    }),
  ]);
}
