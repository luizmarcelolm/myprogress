"use server";

import { idSchema } from "@/lib/schemas/auth";
import type { PhotoResult } from "@/server/photo-actions";
import { deletePhoto, mutePhotoPromptThisMonth } from "@/server/photos";
import { getSessionUser } from "@/server/session";

/** "Excluir foto": the month goes back to having no photo. Only the owner can delete. */
export async function deletePhotoAction(rawId: unknown): Promise<PhotoResult> {
  const user = await getSessionUser();
  if (!user) return { error: "Sua sessão expirou. Entre de novo." };
  const id = idSchema.safeParse(rawId);
  if (!id.success) return { error: "Pedido inválido." };
  return (await deletePhoto(user.id, id.data))
    ? { ok: true }
    : { error: "Essa foto não existe mais." };
}

/** "Não pedir mais neste mês" on the photo popup. */
export async function mutePhotoPromptAction(): Promise<PhotoResult> {
  const user = await getSessionUser();
  if (!user) return { error: "Sua sessão expirou. Entre de novo." };
  await mutePhotoPromptThisMonth(user.id);
  return { ok: true };
}
