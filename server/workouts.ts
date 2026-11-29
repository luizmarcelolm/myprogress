import { and, asc, count, desc, eq, isNull, notInArray } from "drizzle-orm";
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
import { todayInSaoPaulo } from "@/lib/profile/age";
import type { FinishWorkoutInput, LogSetInput } from "@/lib/schemas/workout";
import { CATALOG_BY_SLUG } from "@/lib/training/catalog";
import { nextWorkout } from "@/lib/training/next-workout";

export type TodayWorkout = {
  dayName: string;
  exerciseCount: number;
  minutes: number;
  /** An unfinished workout continues instead of starting a new one. */
  resume: boolean;
  /** A workout was already finished today. */
  finishedToday: boolean;
};

/** Everything the Hoje workout card needs, in one round of parallel queries. */
async function loadSequence(userId: string) {
  const [days, sessions, settings] = await Promise.all([
    db
      .select({
        id: planDay.id,
        order: planDay.order,
        name: planDay.name,
        exerciseCount: count(planExercise.id),
      })
      .from(trainingPlan)
      .innerJoin(planDay, eq(planDay.planId, trainingPlan.id))
      .leftJoin(planExercise, eq(planExercise.planDayId, planDay.id))
      .where(and(eq(trainingPlan.userId, userId), eq(trainingPlan.active, true)))
      .groupBy(planDay.id)
      .orderBy(asc(planDay.order)),
    db
      .select({
        id: workoutSession.id,
        planDayId: workoutSession.planDayId,
        startedAt: workoutSession.startedAt,
        finishedAt: workoutSession.finishedAt,
      })
      .from(workoutSession)
      .where(eq(workoutSession.userId, userId))
      .orderBy(desc(workoutSession.startedAt))
      .limit(30),
    db
      .select({ minutes: profile.minutesPerSession })
      .from(profile)
      .where(eq(profile.userId, userId))
      .limit(1),
  ]);
  return { days, sessions, minutes: settings[0]?.minutes ?? 60 };
}

export async function getTodayWorkout(userId: string): Promise<TodayWorkout | null> {
  const { days, sessions, minutes } = await loadSequence(userId);
  const next = nextWorkout(days, sessions);
  const day = days.find((d) => d.id === next?.dayId);
  if (!next || !day) return null;
  const latestDone = sessions.find((s) => s.finishedAt);
  const finishedToday =
    !next.resume &&
    sessions[0]?.finishedAt != null &&
    latestDone?.finishedAt != null &&
    todayInSaoPaulo(latestDone.finishedAt) === todayInSaoPaulo();
  return {
    dayName: day.name,
    exerciseCount: day.exerciseCount,
    minutes,
    resume: next.resume,
    finishedToday,
  };
}

/** Starts today's workout, or returns the unfinished one. Returns the session id. */
export async function startWorkout(userId: string): Promise<string | null> {
  const { days, sessions } = await loadSequence(userId);
  const next = nextWorkout(days, sessions);
  if (!next) return null;
  const open = sessions.find((s) => !s.finishedAt && s.planDayId === next.dayId);
  if (open) return open.id;

  // A workout left open from an older plan (the plan was rebuilt meanwhile) is closed first.
  await db
    .update(workoutSession)
    .set({ finishedAt: new Date() })
    .where(
      and(
        eq(workoutSession.userId, userId),
        isNull(workoutSession.finishedAt),
        notInArray(
          workoutSession.planDayId,
          days.map((d) => d.id),
        ),
      ),
    );

  const id = crypto.randomUUID();
  const inserted = await db
    .insert(workoutSession)
    .values({ id, userId, planDayId: next.dayId, startedAt: new Date() })
    .onConflictDoNothing()
    .returning({ id: workoutSession.id });
  if (inserted[0]) return inserted[0].id;
  // Two taps at once: the other request won; use its workout.
  const [existing] = await db
    .select({ id: workoutSession.id })
    .from(workoutSession)
    .where(and(eq(workoutSession.userId, userId), isNull(workoutSession.finishedAt)))
    .limit(1);
  return existing?.id ?? null;
}

/** Stores one set. Safe to repeat: the same set sent twice is saved once. Returns false if refused. */
export async function logSet(userId: string, input: LogSetInput): Promise<boolean> {
  const [slot] = await db
    .select({ plannedSlug: exercise.slug, sets: planExercise.sets })
    .from(planExercise)
    .innerJoin(exercise, eq(exercise.id, planExercise.exerciseId))
    .innerJoin(workoutSession, eq(workoutSession.planDayId, planExercise.planDayId))
    .where(
      and(
        eq(workoutSession.id, input.sessionId),
        eq(workoutSession.userId, userId),
        eq(planExercise.id, input.planExerciseId),
      ),
    )
    .limit(1);
  if (!slot || input.setNumber > slot.sets) return false;

  const [done] = await db
    .select({ slug: exercise.slug })
    .from(exercise)
    .where(eq(exercise.id, input.exerciseId))
    .limit(1);
  const allowed =
    done?.slug === slot.plannedSlug ||
    (done !== undefined &&
      CATALOG_BY_SLUG.get(slot.plannedSlug)?.substitutes.includes(done.slug) === true);
  if (!allowed) return false;

  await db.insert(setLog).values(input).onConflictDoNothing();
  return true;
}

export async function finishWorkout(userId: string, input: FinishWorkoutInput): Promise<boolean> {
  const [session] = await db
    .select({ startedAt: workoutSession.startedAt })
    .from(workoutSession)
    .where(and(eq(workoutSession.id, input.sessionId), eq(workoutSession.userId, userId)))
    .limit(1);
  if (!session) return false;
  const now = Date.now();
  const finishedMs = Math.min(
    Math.max(new Date(input.finishedAt).getTime(), session.startedAt.getTime()),
    now,
  );
  await db
    .update(workoutSession)
    .set({
      finishedAt: new Date(finishedMs),
      durationS: Math.round((finishedMs - session.startedAt.getTime()) / 1000),
      cardioKind: input.cardio ?? null,
    })
    .where(
      and(
        eq(workoutSession.id, input.sessionId),
        eq(workoutSession.userId, userId),
        isNull(workoutSession.finishedAt),
      ),
    );
  return true;
}

export async function savePlateWeight(userId: string, kg: number): Promise<void> {
  await db.update(profile).set({ plateWeightKg: kg }).where(eq(profile.userId, userId));
}
