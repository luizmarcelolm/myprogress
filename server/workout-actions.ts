"use server";

import { redirect } from "next/navigation";
import { finishWorkoutSchema, logSetSchema, plateWeightSchema } from "@/lib/schemas/workout";
import { getSessionUser } from "@/server/session";
import { redoWorkout, startWorkout } from "@/server/today-workout";
import { finishWorkout, logSet, savePlateWeight } from "@/server/workouts";

export type WorkoutResult = { ok: true } | { error: string };

/** "Iniciar treino": opens today's workout (or the unfinished one) and goes to the workout screen. */
export async function startWorkoutAction(): Promise<void> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const sessionId = await startWorkout(user.id);
  if (!sessionId) redirect("/hoje");
  redirect("/treino");
}

/** "Refazer": today's finished workout again, as a new session (the first one is kept). */
export async function redoWorkoutAction(): Promise<void> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const sessionId = await redoWorkout(user.id);
  if (!sessionId) redirect("/hoje");
  redirect("/treino");
}

/** Called from the phone queue; repeating the same set is harmless. */
export async function logSetAction(raw: unknown): Promise<WorkoutResult> {
  const user = await getSessionUser();
  if (!user) return { error: "Sua sessão expirou. Entre de novo." };
  const parsed = logSetSchema.safeParse(raw);
  if (!parsed.success) return { error: "Série inválida." };
  return (await logSet(user.id, parsed.data)) ? { ok: true } : { error: "Série recusada." };
}

export async function finishWorkoutAction(raw: unknown): Promise<WorkoutResult> {
  const user = await getSessionUser();
  if (!user) return { error: "Sua sessão expirou. Entre de novo." };
  const parsed = finishWorkoutSchema.safeParse(raw);
  if (!parsed.success) return { error: "Dados inválidos." };
  return (await finishWorkout(user.id, parsed.data))
    ? { ok: true }
    : { error: "Treino não encontrado." };
}

export async function savePlateWeightAction(kg: unknown): Promise<WorkoutResult> {
  const user = await getSessionUser();
  if (!user) return { error: "Sua sessão expirou. Entre de novo." };
  const parsed = plateWeightSchema.safeParse(kg);
  if (!parsed.success) return { error: "Peso da placa entre 0,5 e 50 kg." };
  await savePlateWeight(user.id, parsed.data);
  return { ok: true };
}
