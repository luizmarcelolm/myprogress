import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profile } from "@/db/schema";
import type { PlanDayItems } from "@/components/plan/plan-days";
import { CATALOG_BY_SLUG } from "@/lib/training/catalog";
import { generatePlan } from "@/lib/training/plan";
import { proposalNote } from "@/lib/training/templates";
import { isTrainingDays } from "@/lib/training/types";
import { getUnavailableEquipment } from "@/server/equipment";

/** The training week the person is about to get, built from the profile and the equipment answers. */
export async function previewPlan(
  userId: string,
): Promise<{ days: PlanDayItems[]; note: string | null } | null> {
  const [[settings], unavailableEquipment] = await Promise.all([
    db
      .select({ trainingDays: profile.trainingDays, restrictions: profile.restrictions })
      .from(profile)
      .where(eq(profile.userId, userId))
      .limit(1),
    getUnavailableEquipment(userId),
  ]);
  const days = settings?.trainingDays;
  if (!settings || !isTrainingDays(days)) return null;
  const plan = generatePlan({
    trainingDays: days,
    restrictions: settings.restrictions,
    unavailableEquipment,
    catalog: CATALOG_BY_SLUG,
  });
  return {
    note: proposalNote(days, settings.restrictions),
    days: plan.days.map((day) => ({
      name: day.name,
      exercises: day.exercises.map((e) => ({
        slug: e.slug,
        namePt: CATALOG_BY_SLUG.get(e.slug)?.namePt ?? e.slug,
        sets: e.sets,
        repMin: e.repMin,
        repMax: e.repMax,
        substituteForName: e.substituteFor
          ? (CATALOG_BY_SLUG.get(e.substituteFor)?.namePt ?? null)
          : null,
      })),
    })),
  };
}
