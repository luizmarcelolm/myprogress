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

const statusSchema = z.object({ id: idSchema, status: z.enum(["active", "blocked"]) });

export async function setUserStatusAction(formData: FormData) {
  const admin = await assertAdmin();
  const { id, status } = statusSchema.parse({
    id: formData.get("id"),
    status: formData.get("status"),
  });
  if (id === admin.id) throw new Error("Forbidden");
  await setUserStatus(id, status);
  revalidatePath(PAGE);
}

export async function deleteUserAction(formData: FormData) {
  const admin = await assertAdmin();
  const id = idSchema.parse(formData.get("id"));
  if (id === admin.id) throw new Error("Forbidden");
  await deleteUser(id);
  revalidatePath(PAGE);
}
