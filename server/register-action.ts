"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { registerSchema } from "@/lib/schemas/auth";
import { auth } from "@/server/auth";
import { allowRequest, clientIp } from "@/server/rate-limit";
import { EmailTakenError, InviteInvalidError, registerWithInvite } from "@/server/invites";

export type RegisterState = { error: string } | null;

const INVALID = "Convite inválido ou expirado. Peça um novo ao administrador.";

export async function registerAction(
  _prev: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  if (!(await allowRequest(`register:${await clientIp()}`, 10, 10 * 60 * 1000))) {
    return { error: "Muitas tentativas. Aguarde alguns minutos." };
  }
  const parsed = registerSchema.safeParse({
    token: formData.get("token"),
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  try {
    await registerWithInvite(parsed.data);
  } catch (error) {
    if (error instanceof InviteInvalidError) return { error: INVALID };
    if (error instanceof EmailTakenError) return { error: "Este e-mail já está em uso." };
    throw error;
  }
  await auth.api.signInEmail({
    body: { email: parsed.data.email, password: parsed.data.password },
    headers: await headers(),
  });
  redirect("/hoje");
}
