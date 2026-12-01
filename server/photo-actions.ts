"use server";

import { detectMime, PHOTO_MAX_BYTES } from "@/lib/photos/image";
import { monthOf } from "@/lib/photos/month";
import { todayInSaoPaulo } from "@/lib/profile/age";
import { replacePastPhoto, savePhoto } from "@/server/photos";
import { getSessionUser } from "@/server/session";
import { logError } from "@/server/errors";

export type PhotoResult = { ok: true } | { error: string };

/** The monthly progress photo. The phone already shrank it; the server checks size and real type. */
export async function savePhotoAction(formData: FormData): Promise<PhotoResult> {
  const user = await getSessionUser();
  if (!user) return { error: "Sua sessão expirou. Entre de novo." };
  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) return { error: "Escolha uma foto." };
  if (file.size > PHOTO_MAX_BYTES) return { error: "A foto ficou grande demais. Tente outra." };
  const bytes = Buffer.from(await file.arrayBuffer());
  const mime = detectMime(bytes);
  if (!mime) return { error: "Use uma foto JPEG, PNG ou WebP." };
  try {
    const month = formData.get("month");
    if (typeof month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      if (month !== monthOf(todayInSaoPaulo())) {
        const done = await replacePastPhoto(user.id, month, mime, bytes);
        return done ? { ok: true } : { error: "Essa foto não existe mais." };
      }
    }
    await savePhoto(user.id, mime, bytes);
  } catch (error) {
    await logError({
      source: "server",
      route: "savePhotoAction",
      message: error instanceof Error ? error.message : "savePhoto failed",
      stack: error instanceof Error ? error.stack : null,
      userId: user.id,
    });
    return { error: "Não consegui salvar a foto. Tente de novo." };
  }
  return { ok: true };
}
