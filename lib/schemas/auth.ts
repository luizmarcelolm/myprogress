import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email("E-mail inválido.").max(254);

export const passwordSchema = z
  .string()
  .min(8, "A senha precisa ter pelo menos 8 caracteres.")
  .max(128, "A senha é longa demais.");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

export const registerSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  name: z.string().trim().min(2, "Informe seu nome.").max(80),
  email: emailSchema,
  password: passwordSchema,
});

export const idSchema = z.string().min(1).max(64);
