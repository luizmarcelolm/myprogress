"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { idSchema } from "@/lib/schemas/auth";
import { assertAdmin } from "@/server/session";
import { createInvite, revokeInvite } from "@/server/invites";
import { deleteUser, setUserStatus } from "@/server/users";

const PAGE = "/perfil/administracao";

export type InviteResult = { link: string; expiresAt: string } | { error: string } | null;

export async function createInviteAction(): Promise<InviteResult> {
  const admin = await assertAdmin();
  const { token, expiresAt } = await createInvite(admin.id);
  const base = (process.env.BETTER_AUTH_URL ?? "").replace(/\/$/, "");
  revalidatePath(PAGE);
  return { link: `${base}/convite/${token}`, expiresAt: expiresAt.toISOString() };
}

export async function revokeInviteAction(formData: FormData) {
  await assertAdmin();
  const id = idSchema.parse(formData.get("id"));
  await revokeInvite(id);
  revalidatePath(PAGE);
}

const idsSchema = z.array(idSchema).min(1).max(50);

/** Rejects the request if it includes the admin's own account. */
async function targetIds(ids: unknown): Promise<string[]> {
  const admin = await assertAdmin();
  const parsed = idsSchema.parse(ids);
  if (parsed.includes(admin.id)) throw new Error("Forbidden");
  return parsed;
}

export async function setUsersStatusAction(ids: string[], status: "active" | "blocked") {
  const targets = await targetIds(ids);
  const parsedStatus = z.enum(["active", "blocked"]).parse(status);
  for (const id of targets) await setUserStatus(id, parsedStatus);
  revalidatePath(PAGE);
}

export async function deleteUsersAction(ids: string[]) {
  for (const id of await targetIds(ids)) await deleteUser(id);
  revalidatePath(PAGE);
}
