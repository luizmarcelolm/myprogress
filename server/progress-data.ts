import { and, eq, gt, gte, sql } from "drizzle-orm";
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

export type LoadSeries = { slug: string; name: string; points: WeekPoint[]; lastDay: string };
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
      .select({ slug: exercise.slug, namePt: exercise.namePt, weightKg: setLog.weightKg, day })
      .from(setLog)
      .innerJoin(workoutSession, eq(workoutSession.id, setLog.sessionId))
      .innerJoin(exercise, eq(exercise.id, setLog.exerciseId))
      .where(
        and(eq(workoutSession.userId, userId), gt(setLog.weightKg, 0), sql`${day} >= ${since}`),
      ),
    listReports(userId),
  ]);

  const recent = measurements.filter((m) => m.date >= addDays(today, -WEIGHT_DAYS));
  const loads = loadSeries(sets);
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

/**
 * One series per exercise with a registered load: main lifts first (in the scope order), then the
 * others by name. lastDay lets the screen open the exercise trained most recently.
 */
function loadSeries(sets: { slug: string; namePt: string; weightKg: number; day: string }[]) {
  const bySlug = new Map<string, typeof sets>();
  for (const set of sets) bySlug.set(set.slug, [...(bySlug.get(set.slug) ?? []), set]);
  const rank = (slug: string) => {
    const i = (MAIN_LIFT_SLUGS as readonly string[]).indexOf(slug);
    return i === -1 ? MAIN_LIFT_SLUGS.length : i;
  };
  return [...bySlug.entries()]
    .map(([slug, rows]): LoadSeries => ({
      slug,
      name: CATALOG_BY_SLUG.get(slug)?.namePt ?? rows[0]?.namePt ?? slug,
      points: weeklyMax(
        rows.map((r) => ({ date: r.day, value: r.weightKg })),
        weekStartOf,
      ),
      lastDay: rows.reduce((last, r) => (r.day > last ? r.day : last), ""),
    }))
    .sort((a, b) => rank(a.slug) - rank(b.slug) || a.name.localeCompare(b.name, "pt-BR"));
}
