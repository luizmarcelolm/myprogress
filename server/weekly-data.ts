import { and, count, eq, gte, inArray, isNotNull, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { bodyMeasurement, exercise, mealLog, setLog, workoutSession } from "@/db/schema";
import { MAIN_LIFT_SLUGS, weeklyStrength } from "@/lib/progress/strength";
import type { WeekData } from "@/lib/progress/report";
import { addDays, weekEnd, weekStartOf } from "@/lib/progress/week";

const sessionDay = sql<string>`(${workoutSession.startedAt} at time zone 'America/Sao_Paulo')::date::text`;

export type WeekCounts = { mealsDone: number; workoutsDone: number };

/**
 * Raw numbers of the three weeks a report needs ([two weeks ago, last week, `weekStart`]) plus
 * the meals and workouts done in the reported week. Four queries, run together.
 */
export async function loadWeeks(
  userId: string,
  weekStart: string,
): Promise<{ weeks: [WeekData, WeekData, WeekData]; counts: WeekCounts }> {
  const starts = [addDays(weekStart, -14), addDays(weekStart, -7), weekStart] as const;
  const from = starts[0];
  const to = weekEnd(weekStart);

  const [measurements, sets, [meals], [workouts]] = await Promise.all([
    db
      .select({
        date: bodyMeasurement.date,
        weightKg: bodyMeasurement.weightKg,
        waistCm: bodyMeasurement.waistCm,
      })
      .from(bodyMeasurement)
      .where(
        and(
          eq(bodyMeasurement.userId, userId),
          gte(bodyMeasurement.date, from),
          lte(bodyMeasurement.date, to),
        ),
      ),
    db
      .select({
        slug: exercise.slug,
        weightKg: setLog.weightKg,
        reps: setLog.reps,
        day: sessionDay,
      })
      .from(setLog)
      .innerJoin(workoutSession, eq(workoutSession.id, setLog.sessionId))
      .innerJoin(exercise, eq(exercise.id, setLog.exerciseId))
      .where(
        and(
          eq(workoutSession.userId, userId),
          inArray(exercise.slug, [...MAIN_LIFT_SLUGS]),
          sql`${sessionDay} >= ${from} and ${sessionDay} <= ${to}`,
        ),
      ),
    db
      .select({ total: count() })
      .from(mealLog)
      .where(
        and(
          eq(mealLog.userId, userId),
          gte(mealLog.date, weekStart),
          lte(mealLog.date, to),
          eq(mealLog.status, "done"), // "Alterei" alone is not eaten yet
        ),
      ),
    db
      // One workout per day: redoing the day's workout ("Refazer") does not count twice.
      .select({ total: sql<number>`count(distinct ${sessionDay})::int` })
      .from(workoutSession)
      .where(
        and(
          eq(workoutSession.userId, userId),
          isNotNull(workoutSession.finishedAt),
          sql`${sessionDay} >= ${weekStart} and ${sessionDay} <= ${to}`,
        ),
      ),
  ]);

  const week = (start: string): WeekData => {
    const inWeek = measurements
      .filter((m) => weekStartOf(m.date) === start)
      .sort((a, b) => a.date.localeCompare(b.date));
    const lastWaist = [...inWeek].reverse().find((m) => m.waistCm !== null);
    return {
      weekStart: start,
      // The weight of the week is the last weigh-in (the Sunday one), a single value.
      weighIns: inWeek.length > 0 ? [(inWeek.at(-1) as (typeof inWeek)[number]).weightKg] : [],
      waistCm: lastWaist?.waistCm ?? null,
      strength: weeklyStrength(sets.filter((s) => weekStartOf(s.day) === start)),
    };
  };
  return {
    weeks: [week(starts[0]), week(starts[1]), week(starts[2])],
    counts: { mealsDone: meals?.total ?? 0, workoutsDone: workouts?.total ?? 0 },
  };
}
