"use server";

import { z } from "zod";
import { CATALOG } from "@/lib/training/catalog";
import { isAlwaysAvailable } from "@/lib/training/equipment";
import { saveEquipmentAnswers } from "@/server/equipment";
import { completeSetup, getSetupState } from "@/server/profile";
import { getSessionUser } from "@/server/session";

export type SetupResult = { ok: true } | { error: string };

const ASKABLE = new Set(CATALOG.map((e) => e.equipment).filter((e) => !isAlwaysAvailable(e)));

const answersSchema = z
  .record(z.string(), z.boolean())
  .refine(
    (answers) => Object.keys(answers).every((key) => ASKABLE.has(key)),
    "Equipamento inválido.",
  );

/** Saves the gym equipment answers of the signed-in user (step 5 of the setup). */
export async function saveEquipmentAction(raw: unknown): Promise<SetupResult> {
  const user = await getSessionUser();
  if (!user) return { error: "Sua sessão expirou. Entre de novo." };
  const parsed = answersSchema.safeParse(raw);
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
