"use server";

import { z } from "zod";
import { todayInSaoPaulo } from "@/lib/profile/age";
import { isValidMeasurementDate } from "@/lib/progress/measurement-date";
import { idSchema } from "@/lib/schemas/auth";
import {
  applyAdjustment,
  applyGoalChange,
  dismissAdjustment,
  dismissGoalChange,
} from "@/server/report-decisions";
import { getSessionUser } from "@/server/session";
import { saveWeighIn } from "@/server/weigh-in";

export type ProgressResult = { ok: true } | { error: string };
const EXPIRED = { error: "Sua sessão expirou. Entre de novo." } as const;

const measureFields = {
  weightKg: z
    .number()
    .min(30, "Peso entre 30 e 300 kg.")
    .max(300, "Peso entre 30 e 300 kg.")
    .optional(),
  waistCm: z
    .number()
    .min(40, "Cintura entre 40 e 200 cm.")
    .max(200, "Cintura entre 40 e 200 cm.")
    .optional(),
};
const hasMeasure = (v: { weightKg?: number | undefined; waistCm?: number | undefined }) =>
  v.weightKg !== undefined || v.waistCm !== undefined;

const weighInSchema = z.object(measureFields).refine(hasMeasure, "Informe o peso.");
const measurementSchema = z
  .object({ date: z.string(), ...measureFields })
  .refine(hasMeasure, "Informe o peso ou a cintura.");

/** "Pesagem da semana": weight and waist, once a week on Sunday. */
export async function saveWeighInAction(raw: unknown): Promise<ProgressResult> {
  const user = await getSessionUser();
  if (!user) return EXPIRED;
  const parsed = weighInSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const result = await saveWeighIn(user.id, parsed.data);
  return result === "ok" ? { ok: true } : { error: "Informe o peso de hoje primeiro." };
}

/** Medidas (Progresso): the weight and/or waist of a chosen day, to register a forgotten day or fix a typo. */
export async function saveMeasurementAction(raw: unknown): Promise<ProgressResult> {
  const user = await getSessionUser();
  if (!user) return EXPIRED;
  const parsed = measurementSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const { date, ...values } = parsed.data;
  if (!isValidMeasurementDate(date, todayInSaoPaulo())) {
    return { error: "Escolha um dia até hoje, dentro do último ano." };
  }
  const result = await saveWeighIn(user.id, values, date);
  return result === "ok" ? { ok: true } : { error: "Esse dia ainda não tem peso. Informe o peso." };
}

const decisions = {
  applyAdjustment,
  dismissAdjustment,
  applyGoalChange,
  dismissGoalChange,
};

/** The buttons of the weekly report card: apply or dismiss the calorie adjustment / the profile change. */
export async function decideReportAction(
  rawId: unknown,
  rawDecision: unknown,
): Promise<ProgressResult> {
  const user = await getSessionUser();
  if (!user) return EXPIRED;
  const id = idSchema.safeParse(rawId);
  const decision = z
    .enum(["applyAdjustment", "dismissAdjustment", "applyGoalChange", "dismissGoalChange"])
    .safeParse(rawDecision);
  if (!id.success || !decision.success) return { error: "Pedido inválido." };
  const done = await decisions[decision.data](user.id, id.data);
  return done ? { ok: true } : { error: "Essa decisão não está mais disponível." };
}
