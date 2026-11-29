"use server";

import { profileInputSchema } from "@/lib/schemas/profile";
import { getSessionUser } from "@/server/session";
import { getSetupState, saveProfile } from "@/server/profile";
import { rebuildPlan } from "@/server/plans";

export type SaveProfileResult = { ok: true } | { error: string };

/** Saves the signed-in user's own profile. The user id always comes from the session. */
export async function saveProfileAction(raw: unknown): Promise<SaveProfileResult> {
  const user = await getSessionUser();
  if (!user) return { error: "Sua sessão expirou. Entre de novo." };
  const parsed = profileInputSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  await saveProfile(user.id, parsed.data);
  // Days per week or restrictions may have changed: rebuild the plan (older plans stay as history).
  if ((await getSetupState(user.id)) === "done") await rebuildPlan(user.id);
  // No revalidatePath: it would re-render the setup page mid-wizard. Dynamic pages are never cached.
  return { ok: true };
}
