import { and, asc, count, desc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { exercise, planDay, planExercise, profile, setLog, workoutSession } from "@/db/schema";
import { todayInSaoPaulo } from "@/lib/profile/age";
import { weekStartOf } from "@/lib/progress/week";
import { CATALOG_BY_SLUG } from "@/lib/training/catalog";
import { isUsable } from "@/lib/training/plan";
import type { PerformedSet } from "@/lib/training/progression";
import type { ExerciseInfo, WorkoutScreenData } from "@/lib/training/workout-types";
import { getUnavailableEquipment } from "@/server/equipment";

/** Exercises (planned plus usable substitutes) that can show up in the running workout. */
function candidateSlugs(plannedSlug: string, rules: Parameters<typeof isUsable>[1]): string[] {
  const planned = CATALOG_BY_SLUG.get(plannedSlug);
  if (!planned) return [plannedSlug];
  const substitutes = planned.substitutes.filter((slug) => {
    const candidate = CATALOG_BY_SLUG.get(slug);
    return candidate !== undefined && isUsable(candidate, rules);
  });
  return [plannedSlug, ...substitutes];
}

/** The unfinished workout with everything needed to run it, or null when there is none. */
export async function getWorkoutScreen(userId: string): Promise<WorkoutScreenData | null> {
  const [[session], [settings], unavailableEquipment, [cardio]] = await Promise.all([
    db
      .select({
        id: workoutSession.id,
        startedAt: workoutSession.startedAt,
        planDayId: workoutSession.planDayId,
        dayName: planDay.name,
      })
      .from(workoutSession)
      .innerJoin(planDay, eq(planDay.id, workoutSession.planDayId))
      .where(and(eq(workoutSession.userId, userId), isNull(workoutSession.finishedAt)))
      .limit(1),
    db
      .select({ plateWeightKg: profile.plateWeightKg, restrictions: profile.restrictions })
      .from(profile)
      .where(eq(profile.userId, userId))
      .limit(1),
    getUnavailableEquipment(userId),
    db
      .select({ total: count() })
      .from(workoutSession)
      .where(
        and(
          eq(workoutSession.userId, userId),
          isNotNull(workoutSession.cardioKind),
          sql`(${workoutSession.startedAt} at time zone 'America/Sao_Paulo')::date >= ${weekStartOf(todayInSaoPaulo())}::date`,
        ),
      ),
  ]);
  if (!session || !settings) return null;

  const [slotRows, logged] = await Promise.all([
    db
      .select({
        id: planExercise.id,
        sets: planExercise.sets,
        repMin: planExercise.repMin,
        repMax: planExercise.repMax,
        plannedSlug: exercise.slug,
      })
      .from(planExercise)
      .innerJoin(exercise, eq(exercise.id, planExercise.exerciseId))
      .where(eq(planExercise.planDayId, session.planDayId))
      .orderBy(asc(planExercise.order)),
    db
      .select({
        id: setLog.id,
        planExerciseId: setLog.planExerciseId,
        exerciseId: setLog.exerciseId,
        setNumber: setLog.setNumber,
        weightKg: setLog.weightKg,
        reps: setLog.reps,
        effort: setLog.effort,
      })
      .from(setLog)
      .where(eq(setLog.sessionId, session.id))
      .orderBy(asc(setLog.setNumber)),
  ]);

  const rules = { restrictions: settings.restrictions, unavailableEquipment };
  const slugsBySlot = slotRows.map((slot) => candidateSlugs(slot.plannedSlug, rules));
  const allSlugs = [...new Set(slugsBySlot.flat())];
  const exerciseRows = await db
    .select({
      id: exercise.id,
      slug: exercise.slug,
      namePt: exercise.namePt,
      instructionsPt: exercise.instructionsPt,
      equipment: exercise.equipment,
      restSeconds: exercise.restSeconds,
    })
    .from(exercise)
    .where(inArray(exercise.slug, allSlugs));
  const idBySlug = new Map(exerciseRows.map((row) => [row.slug, row.id]));

  const historyRows = await db
    .select({
      exerciseId: setLog.exerciseId,
      sessionId: setLog.sessionId,
      setNumber: setLog.setNumber,
      weightKg: setLog.weightKg,
      reps: setLog.reps,
      effort: setLog.effort,
    })
    .from(setLog)
    .innerJoin(workoutSession, eq(workoutSession.id, setLog.sessionId))
    .where(
      and(
        eq(workoutSession.userId, userId),
        isNotNull(workoutSession.finishedAt),
        inArray(
          setLog.exerciseId,
          exerciseRows.map((r) => r.id),
        ),
      ),
    )
    .orderBy(desc(workoutSession.startedAt), asc(setLog.setNumber))
    .limit(800);

  // Only the most recent finished workout of each exercise matters.
  const latestSession = new Map<string, string>();
  const history = new Map<string, PerformedSet[]>();
  for (const row of historyRows) {
    const seen = latestSession.get(row.exerciseId);
    if (seen === undefined) latestSession.set(row.exerciseId, row.sessionId);
    else if (seen !== row.sessionId) continue;
    const list = history.get(row.exerciseId) ?? [];
    list.push({
      setNumber: row.setNumber,
      weightKg: row.weightKg,
      reps: row.reps,
      effort: row.effort,
    });
    history.set(row.exerciseId, list);
  }

  const exercises: Record<string, ExerciseInfo> = {};
  for (const row of exerciseRows) {
    exercises[row.id] = { ...row, history: history.get(row.id) ?? null };
  }

  return {
    sessionId: session.id,
    startedAt: session.startedAt.toISOString(),
    dayName: session.dayName,
    plateWeightKg: settings.plateWeightKg,
    cardioThisWeek: cardio?.total ?? 0,
    slots: slotRows.map((slot, index) => ({
      planExerciseId: slot.id,
      sets: slot.sets,
      repMin: slot.repMin,
      repMax: slot.repMax,
      optionIds: (slugsBySlot[index] ?? []).flatMap((slug) => idBySlug.get(slug) ?? []),
    })),
    exercises,
    logged,
  };
}
