import { and, asc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { exercise, planDay, planExercise, profile, trainingPlan } from "@/db/schema";
import { todayInSaoPaulo } from "@/lib/profile/age";
import { CATALOG_BY_SLUG } from "@/lib/training/catalog";
import { generatePlan } from "@/lib/training/plan";
import { isTrainingDays } from "@/lib/training/types";
import { getUnavailableEquipment } from "@/server/equipment";

/**
 * Builds the plan from the profile (days per week, restrictions) and the gym equipment, and makes
 * it the active one. Older plans stay in the database (inactive) so history is never lost.
 */
export async function rebuildPlan(userId: string): Promise<void> {
  const [settings] = await db
    .select({ trainingDays: profile.trainingDays, restrictions: profile.restrictions })
    .from(profile)
    .where(eq(profile.userId, userId))
    .limit(1);
  if (!settings) throw new Error("Profile not found");
  const days = settings.trainingDays;
  if (!isTrainingDays(days)) throw new Error("Invalid training days");

  const [unavailableEquipment, exerciseRows] = await Promise.all([
    getUnavailableEquipment(userId),
    db.select({ id: exercise.id, slug: exercise.slug }).from(exercise),
  ]);
  const ids = new Map(exerciseRows.map((r) => [r.slug, r.id]));
  const idOf = (slug: string) => {
    const id = ids.get(slug);
    if (!id) throw new Error(`Exercise not seeded: ${slug} (run npm run db:seed)`);
    return id;
  };

  const plan = generatePlan({
    trainingDays: days,
    restrictions: settings.restrictions,
    unavailableEquipment,
    catalog: CATALOG_BY_SLUG,
  });

  const planId = crypto.randomUUID();
  const dayRows = plan.days.map((day, order) => ({
    id: crypto.randomUUID(),
    planId,
    order: order + 1,
    name: day.name,
  }));
  const exerciseRowsToInsert = plan.days.flatMap((day, dayIndex) =>
    day.exercises.map((e, order) => ({
      id: crypto.randomUUID(),
      planDayId: (dayRows[dayIndex] as { id: string }).id,
      exerciseId: idOf(e.slug),
      order: order + 1,
      sets: e.sets,
      repMin: e.repMin,
      repMax: e.repMax,
      substituteForId: e.substituteFor ? idOf(e.substituteFor) : null,
    })),
  );

  await db.batch([
    db
      .update(trainingPlan)
      .set({ active: false })
      .where(and(eq(trainingPlan.userId, userId), eq(trainingPlan.active, true))),
    db.insert(trainingPlan).values({
      id: planId,
      userId,
      split: plan.split,
      startDate: todayInSaoPaulo(),
      active: true,
    }),
    db.insert(planDay).values(dayRows),
    db.insert(planExercise).values(exerciseRowsToInsert),
  ]);
}

export type PlanExerciseView = {
  slug: string;
  namePt: string;
  sets: number;
  repMin: number;
  repMax: number;
  substituteForName: string | null;
};
export type PlanDayView = { id: string; name: string; exercises: PlanExerciseView[] };
export type PlanView = { split: string; days: PlanDayView[] };

/** The active plan in one query (no query per day or exercise). */
export async function getActivePlan(userId: string): Promise<PlanView | null> {
  const replaced = alias(exercise, "replaced");
  const rows = await db
    .select({
      split: trainingPlan.split,
      dayId: planDay.id,
      dayName: planDay.name,
      slug: exercise.slug,
      namePt: exercise.namePt,
      sets: planExercise.sets,
      repMin: planExercise.repMin,
      repMax: planExercise.repMax,
      substituteForName: replaced.namePt,
    })
    .from(trainingPlan)
    .innerJoin(planDay, eq(planDay.planId, trainingPlan.id))
    .innerJoin(planExercise, eq(planExercise.planDayId, planDay.id))
    .innerJoin(exercise, eq(exercise.id, planExercise.exerciseId))
    .leftJoin(replaced, eq(replaced.id, planExercise.substituteForId))
    .where(and(eq(trainingPlan.userId, userId), eq(trainingPlan.active, true)))
    .orderBy(asc(planDay.order), asc(planExercise.order));

  const first = rows[0];
  if (!first) return null;
  const days: PlanDayView[] = [];
  for (const row of rows) {
    let day = days.at(-1);
    if (!day || day.id !== row.dayId) {
      day = { id: row.dayId, name: row.dayName, exercises: [] };
      days.push(day);
    }
    day.exercises.push({
      slug: row.slug,
      namePt: row.namePt,
      sets: row.sets,
      repMin: row.repMin,
      repMax: row.repMax,
      substituteForName: row.substituteForName,
    });
  }
  return { split: first.split, days };
}
