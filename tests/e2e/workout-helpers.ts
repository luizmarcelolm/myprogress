import { expect, type Page } from "@playwright/test";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  exercise,
  planDay,
  planExercise,
  profile,
  setLog,
  trainingPlan,
  workoutSession,
} from "@/db/schema";

export async function seedPlateWeight(userId: string, kg: number) {
  await db.update(profile).set({ plateWeightKg: kg }).where(eq(profile.userId, userId));
}

type SeedSet = { reps: number; weightKg: number; effort?: "easy" | "on_point" | "hard" };

/**
 * Inserts a finished workout straight into the database: `dayOrder` is the position in the plan
 * (1 = first day), `hoursAgo` how long ago it started, `sets` the sets done per exercise slug.
 */
export async function seedFinishedWorkout(
  userId: string,
  opts: {
    dayOrder: number;
    /** How long ago it started; ignored when `at` is given. */
    hoursAgo?: number;
    at?: Date;
    sets?: Record<string, SeedSet[]>;
  },
) {
  const [day] = await db
    .select({ id: planDay.id })
    .from(planDay)
    .innerJoin(trainingPlan, eq(trainingPlan.id, planDay.planId))
    .where(
      and(
        eq(trainingPlan.userId, userId),
        eq(trainingPlan.active, true),
        eq(planDay.order, opts.dayOrder),
      ),
    )
    .limit(1);
  if (!day) throw new Error("plan day not found");
  const sessionId = crypto.randomUUID();
  const startedAt = opts.at ?? new Date(Date.now() - (opts.hoursAgo ?? 0) * 3600_000);
  await db.insert(workoutSession).values({
    id: sessionId,
    userId,
    planDayId: day.id,
    startedAt,
    finishedAt: new Date(startedAt.getTime() + 3600_000),
    durationS: 3600,
  });
  for (const [slug, sets] of Object.entries(opts.sets ?? {})) {
    const [slot] = await db
      .select({ planExerciseId: planExercise.id, exerciseId: exercise.id })
      .from(planExercise)
      .innerJoin(exercise, eq(exercise.id, planExercise.exerciseId))
      .where(and(eq(planExercise.planDayId, day.id), eq(exercise.slug, slug)))
      .limit(1);
    if (!slot) throw new Error(`exercise ${slug} not in day ${opts.dayOrder}`);
    await db.insert(setLog).values(
      sets.map((s, i) => ({
        id: crypto.randomUUID(),
        sessionId,
        planExerciseId: slot.planExerciseId,
        exerciseId: slot.exerciseId,
        setNumber: i + 1,
        weightKg: s.weightKg,
        reps: s.reps,
        effort: s.effort ?? ("on_point" as const),
      })),
    );
  }
  return sessionId;
}

/** Slugs of the exercises with logged sets, oldest set first. */
export async function loggedSlugs(userId: string): Promise<string[]> {
  const rows = await db
    .select({ slug: exercise.slug })
    .from(setLog)
    .innerJoin(workoutSession, eq(workoutSession.id, setLog.sessionId))
    .innerJoin(exercise, eq(exercise.id, setLog.exerciseId))
    .where(eq(workoutSession.userId, userId))
    .orderBy(asc(setLog.setNumber));
  return rows.map((r) => r.slug);
}

export async function latestSessionId(userId: string): Promise<string | undefined> {
  const [row] = await db
    .select({ id: workoutSession.id })
    .from(workoutSession)
    .where(eq(workoutSession.userId, userId))
    .orderBy(desc(workoutSession.startedAt))
    .limit(1);
  return row?.id;
}

export const feito = (page: Page) => page.getByRole("button", { name: "Feito", exact: true });
export const weightInput = (page: Page) => page.getByLabel(/^Carga/);

/** Taps "Feito" and, if a rest screen shows up, skips it. */
export async function doneAndSkipRest(page: Page) {
  const rest = page.getByTestId("rest-screen");
  const summary = page.getByTestId("workout-summary");
  await feito(page).click();
  await expect(rest.or(summary)).toBeVisible();
  if (await rest.isVisible()) await page.getByRole("button", { name: "Pular descanso" }).click();
}

/** Does every set of the workout, typing `firstLoad` where the exercise has no suggestion yet. */
export async function runWorkout(page: Page, firstLoad = "20") {
  const label = page.getByTestId("set-label");
  const summary = page.getByTestId("workout-summary");
  for (;;) {
    await expect(label.or(summary)).toBeVisible();
    if (await summary.isVisible()) return;
    const weight = weightInput(page);
    if ((await weight.count()) > 0 && (await weight.inputValue()) === "") {
      await weight.fill(firstLoad);
    }
    await doneAndSkipRest(page);
  }
}

export async function latestCardio(userId: string): Promise<string | null | undefined> {
  const [row] = await db
    .select({ cardio: workoutSession.cardioKind })
    .from(workoutSession)
    .where(eq(workoutSession.userId, userId))
    .orderBy(desc(workoutSession.startedAt))
    .limit(1);
  return row?.cardio;
}

/** Every workout of the person, oldest first. */
export async function sessionsOf(userId: string) {
  return db
    .select({ planDayId: workoutSession.planDayId, finishedAt: workoutSession.finishedAt })
    .from(workoutSession)
    .where(eq(workoutSession.userId, userId))
    .orderBy(asc(workoutSession.startedAt));
}
