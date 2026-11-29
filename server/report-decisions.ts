import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { profile, weeklyReport } from "@/db/schema";
import { computeTargets, proteinTarget } from "@/lib/nutrition/targets";
import { ageOn, todayInSaoPaulo } from "@/lib/profile/age";
import { acceptSuggestion } from "@/server/diet-suggestion";
import { hasMenu } from "@/server/menus";
import { getProfileInput } from "@/server/profile";
import { getTargets, saveTarget } from "@/server/targets";

type Decision = "adjustment" | "goal";

async function pendingReport(userId: string, reportId: string) {
  const [report] = await db
    .select()
    .from(weeklyReport)
    .where(and(eq(weeklyReport.id, reportId), eq(weeklyReport.userId, userId)))
    .limit(1);
  return report;
}

async function setStatus(reportId: string, decision: Decision, status: "applied" | "dismissed") {
  await db
    .update(weeklyReport)
    .set(
      decision === "adjustment" ? { adjustmentStatus: status } : { goalSuggestionStatus: status },
    )
    .where(eq(weeklyReport.id, reportId));
}

/** "Aplicar ajuste": the weekly calorie change becomes the new target and the menu is adjusted to it. */
export async function applyAdjustment(userId: string, reportId: string): Promise<boolean> {
  const report = await pendingReport(userId, reportId);
  const current = await getTargets(userId);
  if (!report || !current || report.adjustmentStatus !== "pending" || report.adjustmentKcal === 0)
    return false;
  // Protein only moves with the weight (docs/escopo.md 6.4).
  const protein = report.avgWeight === null ? current.proteinG : proteinTarget(report.avgWeight);
  await saveTarget(
    userId,
    current.kcal + report.adjustmentKcal,
    protein,
    `Ajuste semanal (${report.rule})`,
  );
  if (await hasMenu(userId)) await acceptSuggestion(userId);
  await setStatus(reportId, "adjustment", "applied");
  return true;
}

export async function dismissAdjustment(userId: string, reportId: string): Promise<boolean> {
  const report = await pendingReport(userId, reportId);
  if (!report || report.adjustmentStatus !== "pending") return false;
  await setStatus(reportId, "adjustment", "dismissed");
  return true;
}

/** "Concordo": switches the profile and recalculates the targets from the formula. */
export async function applyGoalChange(userId: string, reportId: string): Promise<boolean> {
  const report = await pendingReport(userId, reportId);
  if (!report?.goalSuggestion || report.goalSuggestionStatus !== "pending") return false;
  await db
    .update(profile)
    .set({ goal: report.goalSuggestion, updatedAt: new Date() })
    .where(eq(profile.userId, userId));
  const info = await getProfileInput(userId);
  if (info) {
    const t = computeTargets({ ...info, age: ageOn(info.birthDate, todayInSaoPaulo()) });
    await saveTarget(userId, t.kcal, t.proteinG, "Troca de perfil");
  }
  await setStatus(reportId, "goal", "applied");
  return true;
}

export async function dismissGoalChange(userId: string, reportId: string): Promise<boolean> {
  const report = await pendingReport(userId, reportId);
  if (!report || report.goalSuggestionStatus !== "pending") return false;
  await setStatus(reportId, "goal", "dismissed");
  return true;
}
