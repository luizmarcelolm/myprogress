import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { exercise, planExercise, profile, setLog, workoutSession } from "@/db/schema";
import type { FinishWorkoutInput, LogSetInput } from "@/lib/schemas/workout";
import { CATALOG_BY_SLUG } from "@/lib/training/catalog";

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
