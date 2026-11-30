"use server";

import { equipmentAnswersSchema } from "@/lib/schemas/equipment";
import { saveEquipmentAnswers } from "@/server/equipment";
import { completeSetup, getSetupState } from "@/server/profile";
import { getSessionUser } from "@/server/session";

export type SetupResult = { ok: true } | { error: string };

/** Saves the gym equipment answers of the signed-in user (step 5 of the setup). */
export async function saveEquipmentAction(raw: unknown): Promise<SetupResult> {
  const user = await getSessionUser();
  if (!user) return { error: "Sua sessão expirou. Entre de novo." };
  const parsed = equipmentAnswersSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  if ((await getSetupState(user.id)) === "none") return { error: "Complete os passos anteriores." };
  await saveEquipmentAnswers(user.id, parsed.data);
  return { ok: true };
}

/** Builds the plan and finishes the setup ("Começar"). */
export async function completeSetupAction(): Promise<SetupResult> {
  const user = await getSessionUser();
  if (!user) return { error: "Sua sessão expirou. Entre de novo." };
  if ((await getSetupState(user.id)) === "none") return { error: "Complete os passos anteriores." };
  await completeSetup(user.id);
  return { ok: true };
}
