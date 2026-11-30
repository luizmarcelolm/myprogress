import { and, asc, count, desc, eq, isNull, notInArray } from "drizzle-orm";
import { db } from "@/db";
import { planDay, planExercise, profile, trainingPlan, workoutSession } from "@/db/schema";
import { todayInSaoPaulo } from "@/lib/profile/age";
import { nextWorkout, sessionsForPlan, type SessionRef } from "@/lib/training/next-workout";

export type TodayWorkout = {
  /** The workout on the card: today's, or the one finished today when `status` is "done". */
  dayName: string;
  exerciseCount: number;
  minutes: number;
  /** "resume": started and not finished. "done": a workout was already finished today. */
  status: "pending" | "resume" | "done";
  /** The workout that comes after the one finished today (only when `status` is "done"). */
  nextDayName: string | null;
};

/** Everything the Hoje workout card needs, in one round of parallel queries. */
async function loadSequence(userId: string) {
  const [days, history, settings] = await Promise.all([
    db
      .select({
        id: planDay.id,
        order: planDay.order,
        name: planDay.name,
        split: trainingPlan.split,
        exerciseCount: count(planExercise.id),
      })
      .from(trainingPlan)
      .innerJoin(planDay, eq(planDay.planId, trainingPlan.id))
      .leftJoin(planExercise, eq(planExercise.planDayId, planDay.id))
      .where(and(eq(trainingPlan.userId, userId), eq(trainingPlan.active, true)))
      .groupBy(planDay.id, trainingPlan.split)
      .orderBy(asc(planDay.order)),
    db
      .select({
        planDayId: workoutSession.planDayId,
        startedAt: workoutSession.startedAt,
        finishedAt: workoutSession.finishedAt,
        dayOrder: planDay.order,
        split: trainingPlan.split,
      })
      .from(workoutSession)
      .innerJoin(planDay, eq(planDay.id, workoutSession.planDayId))
      .innerJoin(trainingPlan, eq(trainingPlan.id, planDay.planId))
      .where(eq(workoutSession.userId, userId))
      .orderBy(desc(workoutSession.startedAt))
      .limit(30),
    db
      .select({ minutes: profile.minutesPerSession })
      .from(profile)
      .where(eq(profile.userId, userId))
      .limit(1),
  ]);
  const split = days[0]?.split ?? "";
  // Workouts done before the plan was rebuilt still place the person in the sequence.
  const sessions: SessionRef[] = sessionsForPlan(days, split, history);
  return { days, sessions, minutes: settings[0]?.minutes ?? 60 };
}

export async function getTodayWorkout(userId: string): Promise<TodayWorkout | null> {
  const { days, sessions, minutes } = await loadSequence(userId);
  const next = nextWorkout(days, sessions);
  const nextDay = days.find((d) => d.id === next?.dayId);
  if (!next || !nextDay) return null;
  if (next.resume) {
    return { ...summaryOf(nextDay, minutes), status: "resume", nextDayName: null };
  }

  const latest = sessions[0];
  const doneToday =
    latest?.finishedAt != null && todayInSaoPaulo(latest.finishedAt) === todayInSaoPaulo();
  const doneDay = doneToday ? days.find((d) => d.id === latest?.planDayId) : undefined;
  if (doneDay) {
    return { ...summaryOf(doneDay, minutes), status: "done", nextDayName: nextDay.name };
  }
  return { ...summaryOf(nextDay, minutes), status: "pending", nextDayName: null };
}

const summaryOf = (day: { name: string; exerciseCount: number }, minutes: number) => ({
  dayName: day.name,
  exerciseCount: day.exerciseCount,
  minutes,
});

/** Opens a workout of the given day, or returns the one already open (two taps at once). */
async function openSession(userId: string, dayId: string): Promise<string | null> {
  const id = crypto.randomUUID();
  const inserted = await db
    .insert(workoutSession)
    .values({ id, userId, planDayId: dayId, startedAt: new Date() })
    .onConflictDoNothing()
    .returning({ id: workoutSession.id });
  if (inserted[0]) return inserted[0].id;
  const [existing] = await db
    .select({ id: workoutSession.id })
    .from(workoutSession)
    .where(and(eq(workoutSession.userId, userId), isNull(workoutSession.finishedAt)))
    .limit(1);
  return existing?.id ?? null;
}

/** Starts today's workout, or returns the unfinished one. Returns the session id. */
export async function startWorkout(userId: string): Promise<string | null> {
  const { days, sessions } = await loadSequence(userId);
  const next = nextWorkout(days, sessions);
  if (!next) return null;
  const [open] = await db
    .select({ id: workoutSession.id, planDayId: workoutSession.planDayId })
    .from(workoutSession)
    .where(and(eq(workoutSession.userId, userId), isNull(workoutSession.finishedAt)))
    .limit(1);
  if (open && open.planDayId === next.dayId) return open.id;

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
  return openSession(userId, next.dayId);
}

/**
 * "Refazer": a new session of the workout finished today. The first one stays in the history; the
 * sequence does not move (the next workout is still the next one), and the weekly adherence counts
 * one workout per day. Only possible on the day the workout was finished.
 */
export async function redoWorkout(userId: string): Promise<string | null> {
  const { days, sessions } = await loadSequence(userId);
  const latest = sessions[0];
  if (!latest?.finishedAt || todayInSaoPaulo(latest.finishedAt) !== todayInSaoPaulo()) return null;
  if (!days.some((d) => d.id === latest.planDayId)) return null;
  return openSession(userId, latest.planDayId);
}
