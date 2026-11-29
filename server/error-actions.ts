"use server";

import { z } from "zod";
import { logError, resolveError } from "@/server/errors";
import { assertAdmin, getSessionUser } from "@/server/session";
import { revalidatePath } from "next/cache";

const clientErrorSchema = z.object({
  route: z.string().max(200),
  message: z.string().max(1000),
  stack: z.string().max(8000).optional(),
});

/** Called by the error screens to report an error that happened in the browser. */
export async function reportClientErrorAction(raw: unknown): Promise<void> {
  const parsed = clientErrorSchema.safeParse(raw);
  if (!parsed.success) return;
  const user = await getSessionUser();
  await logError({ source: "client", userId: user?.id ?? null, ...parsed.data });
}

/** "Marcar como resolvido" (administrator only, checked here on the server). */
export async function resolveErrorAction(formData: FormData): Promise<void> {
  await assertAdmin();
  const id = z.string().min(1).max(64).parse(formData.get("id"));
  await resolveError(id);
  revalidatePath("/perfil/administracao/erros");
  revalidatePath("/perfil");
}
