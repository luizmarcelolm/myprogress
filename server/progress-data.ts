import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { bodyMeasurement, exercise, setLog, workoutSession } from "@/db/schema";
import { todayInSaoPaulo } from "@/lib/profile/age";
import {
  movingAverage,
  weeklyLatest,
  weeklyMax,
  type AveragedPoint,
  type WeekPoint,
} from "@/lib/progress/series";
import { MAIN_LIFT_SLUGS } from "@/lib/progress/strength";
import { addDays, weekStartOf } from "@/lib/progress/week";
import { CATALOG_BY_SLUG } from "@/lib/training/catalog";
import { listReports, type StoredReport } from "@/server/weekly-report";

export type LoadSeries = { slug: string; name: string; points: WeekPoint[] };
export type ProgressData = {
  weights: AveragedPoint[];
  waists: WeekPoint[];
  loads: LoadSeries[];
  reports: StoredReport[];
};

const WEIGHT_DAYS = 90;
const WEEKS_BACK = 12;

/** Everything the Progress screen draws, in one round of parallel queries. */
export async function getProgressData(userId: string): Promise<ProgressData> {
  const today = todayInSaoPaulo();
  const since = addDays(weekStartOf(today), -7 * WEEKS_BACK);
  const day = sql<string>`(${workoutSession.startedAt} at time zone 'America/Sao_Paulo')::date::text`;

  const [measurements, sets, reports] = await Promise.all([
    db
      .select({
        date: bodyMeasurement.date,
        weightKg: bodyMeasurement.weightKg,
        waistCm: bodyMeasurement.waistCm,
      })
      .from(bodyMeasurement)
      .where(and(eq(bodyMeasurement.userId, userId), gte(bodyMeasurement.date, since))),
    db
      .select({ slug: exercise.slug, weightKg: setLog.weightKg, day })
      .from(setLog)
      .innerJoin(workoutSession, eq(workoutSession.id, setLog.sessionId))
      .innerJoin(exercise, eq(exercise.id, setLog.exerciseId))
      .where(
        and(
          eq(workoutSession.userId, userId),
          inArray(exercise.slug, [...MAIN_LIFT_SLUGS]),
          sql`${day} >= ${since}`,
        ),
      ),
    listReports(userId),
  ]);

  const recent = measurements.filter((m) => m.date >= addDays(today, -WEIGHT_DAYS));
  const loads = MAIN_LIFT_SLUGS.flatMap((slug): LoadSeries[] => {
    const points = weeklyMax(
      sets
        .filter((s) => s.slug === slug && s.weightKg > 0)
        .map((s) => ({ date: s.day, value: s.weightKg })),
      weekStartOf,
    );
    return points.length === 0
      ? []
      : [{ slug, name: CATALOG_BY_SLUG.get(slug)?.namePt ?? slug, points }];
  });
  return {
    weights: movingAverage(recent.map((m) => ({ date: m.date, value: m.weightKg }))),
    waists: weeklyLatest(
      measurements
        .filter((m) => m.waistCm !== null)
        .map((m) => ({ date: m.date, value: m.waistCm as number })),
      weekStartOf,
    ),
    loads,
    reports,
  };
}
