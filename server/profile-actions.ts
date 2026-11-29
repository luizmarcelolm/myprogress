"use server";

import { profileInputSchema } from "@/lib/schemas/profile";
import { getSessionUser } from "@/server/session";
import { saveProfile } from "@/server/profile";

export type SaveProfileResult = { ok: true } | { error: string };

/** Saves the signed-in user's own profile. The user id always comes from the session. */
export async function saveProfileAction(raw: unknown): Promise<SaveProfileResult> {
  const user = await getSessionUser();
  if (!user) return { error: "Sua sessão expirou. Entre de novo." };
  const parsed = profileInputSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  await saveProfile(user.id, parsed.data);
  // No revalidatePath: it would re-render /configuracao, which redirects once a profile exists,
  // and the wizard would skip its result screen. Dynamic pages are never cached anyway.
  return { ok: true };
}
