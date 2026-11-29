import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { profile, weeklyReport } from "@/db/schema";
import { describeChange } from "@/lib/nutrition/menu-adjust";
import { todayInSaoPaulo } from "@/lib/profile/age";
import { buildReport, reportLines } from "@/lib/progress/report";
import { lastCompletedWeekStart, weekEnd } from "@/lib/progress/week";
import { CATALOG_BY_SLUG } from "@/lib/training/catalog";
import { computeSuggestion } from "@/server/diet-suggestion";
import { getProfileInput, getSetupState } from "@/server/profile";
import { getTargets } from "@/server/targets";
import { loadWeeks } from "@/server/weekly-data";

export type StoredReport = typeof weeklyReport.$inferSelect;

const exerciseName = (slug: string) => CATALOG_BY_SLUG.get(slug)?.namePt ?? slug;

async function reportOfWeek(userId: string, weekStart: string): Promise<StoredReport | undefined> {
  const [row] = await db
    .select()
    .from(weeklyReport)
    .where(and(eq(weeklyReport.userId, userId), eq(weeklyReport.weekStart, weekStart)))
    .limit(1);
  return row;
}

/**
 * The report of the week that just ended (docs/escopo.md 6): made on the first open of the new
 * week, once, and kept. Returns null when the person did not exist yet in that week.
 */
export async function ensureWeeklyReport(userId: string): Promise<StoredReport | null> {
  const weekStart = lastCompletedWeekStart(todayInSaoPaulo());
  const existing = await reportOfWeek(userId, weekStart);
  if (existing) return existing;
  // Cheap checks first: someone who joined after that week has nothing to report about it.
  const [created] = await db
    .select({ createdAt: profile.createdAt, days: profile.trainingDays })
    .from(profile)
    .where(eq(profile.userId, userId))
    .limit(1);
  if (!created || created.createdAt.toISOString().slice(0, 10) > weekEnd(weekStart)) return null;
  if ((await getSetupState(userId)) !== "done") return null;

  const [info, saved, data] = await Promise.all([
    getProfileInput(userId),
    getTargets(userId),
    loadWeeks(userId, weekStart),
  ]);
  if (!info || !saved) return null;

  const report = buildReport({
    goal: info.goal,
    heightCm: info.heightCm,
    currentKcal: saved.kcal,
    restingKcal: saved.restingKcal,
    weeks: data.weeks,
    mealsDone: data.counts.mealsDone,
    workoutsDone: Math.min(data.counts.workoutsDone, created.days),
    workoutsPlanned: created.days,
  });

  // A calorie change becomes portion changes by the same algorithm of section 5.3.
  let changes: string[] = [];
  if (report.decision.deltaKcal !== 0) {
    const suggestion = await computeSuggestion(userId, {
      kcal: report.decision.newKcal,
      proteinG: saved.proteinG,
    });
    changes = suggestion?.adjustment.changes.map((c) => describeChange(c, suggestion.foods)) ?? [];
  }

  await db
    .insert(weeklyReport)
    .values({
      id: crypto.randomUUID(),
      userId,
      weekStart,
      weighIns: report.weighIns,
      avgWeight: report.avgWeightKg === null ? null : Math.round(report.avgWeightKg * 100) / 100,
      weightChangePct:
        report.weightChangePct === null ? null : Math.round(report.weightChangePct * 1000) / 1000,
      waistChangeCm:
        report.waistChangeCm === null ? null : Math.round(report.waistChangeCm * 10) / 10,
      strengthTrend: report.strength,
      adherenceMeals: report.mealAdherencePct,
      adherenceWorkouts: Math.round(
        (report.workoutsDone / Math.max(report.workoutsPlanned, 1)) * 100,
      ),
      adjustmentKcal: report.decision.deltaKcal,
      rule: report.decision.rule,
      adjustmentStatus: report.decision.deltaKcal !== 0 ? "pending" : "none",
      goalSuggestion: report.goalSuggestion,
      goalSuggestionStatus: report.goalSuggestion ? "pending" : "none",
      lines: reportLines(report, exerciseName, changes),
    })
    .onConflictDoNothing();
  return (await reportOfWeek(userId, weekStart)) ?? null;
}

/** Past reports, newest first (Progress screen). */
export async function listReports(userId: string, limit = 12): Promise<StoredReport[]> {
  return db
    .select()
    .from(weeklyReport)
    .where(eq(weeklyReport.userId, userId))
    .orderBy(desc(weeklyReport.weekStart))
    .limit(limit);
}
