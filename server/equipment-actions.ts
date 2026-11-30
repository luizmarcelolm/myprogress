"use server";

import { equipmentAnswersSchema } from "@/lib/schemas/equipment";
import { CATALOG_BY_SLUG } from "@/lib/training/catalog";
import { generatePlan } from "@/lib/training/plan";
import { getEquipmentAnswers, saveEquipmentAnswers } from "@/server/equipment";
import { rebuildPlan } from "@/server/plans";
import { getProfileInput, getSetupState } from "@/server/profile";
import { getSessionUser } from "@/server/session";

export type EquipmentResult = { ok: true; planRebuilt: boolean } | { error: string };

/**
 * Perfil > Equipamentos da academia: the gym got (or lost) a machine. Saves the answers and, if
 * something changed, rebuilds the plan: the original exercise comes back where a machine now
 * exists, a substitute enters where it no longer does. Load history is kept.
 */
export async function saveEquipmentSettingsAction(raw: unknown): Promise<EquipmentResult> {
  const user = await getSessionUser();
  if (!user) return { error: "Sua sessão expirou. Entre de novo." };
  const parsed = equipmentAnswersSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  if ((await getSetupState(user.id)) !== "done") {
    return { error: "Termine a configuração inicial primeiro." };
  }
  const profile = await getProfileInput(user.id);
  if (!profile) return { error: "Perfil não encontrado." };

  const before = await getEquipmentAnswers(user.id);
  const after = { ...before, ...parsed.data };
  const missing = (answers: Record<string, boolean>) =>
    new Set(Object.entries(answers).flatMap(([name, has]) => (has ? [] : [name])));
  const unavailable = missing(after);
  const changed = [...unavailable].sort().join() !== [...missing(before)].sort().join();

  // The new plan must be possible before anything is saved.
  try {
    generatePlan({
      trainingDays: profile.trainingDays,
      restrictions: profile.restrictions,
      unavailableEquipment: unavailable,
      catalog: CATALOG_BY_SLUG,
    });
  } catch {
    return { error: "Não dá para montar um treino completo sem esses aparelhos." };
  }

  await saveEquipmentAnswers(user.id, parsed.data);
  if (changed) await rebuildPlan(user.id);
  return { ok: true, planRebuilt: changed };
}
