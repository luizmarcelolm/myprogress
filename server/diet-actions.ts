"use server";

import { mealKeySchema, menuItemSchema, menuSchema, searchSchema } from "@/lib/schemas/diet";
import type { Food } from "@/lib/nutrition/foods";
import { acceptSuggestion } from "@/server/diet-suggestion";
import { searchFoods } from "@/server/foods";
import { clearMealLog, markMealDone, saveMealChange } from "@/server/meals";
import { MenuInvalidError, hasMenu, saveMenu } from "@/server/menus";
import { completeSetup } from "@/server/profile";
import { getSessionUser } from "@/server/session";
import { z } from "zod";

export type DietResult = { ok: true } | { error: string };
const EXPIRED = { error: "Sua sessão expirou. Entre de novo." } as const;
const INVALID = { error: "Alimento ou medida inválidos." } as const;

/** Saves the menu the person registered (a new version). */
export async function saveMenuAction(raw: unknown): Promise<DietResult> {
  const user = await getSessionUser();
  if (!user) return EXPIRED;
  const parsed = menuSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Cardápio inválido." };
  try {
    await saveMenu(user.id, parsed.data);
  } catch (error) {
    if (error instanceof MenuInvalidError) return INVALID;
    throw error;
  }
  return { ok: true };
}

/** Food search for the picker (name, ignoring accents). */
export async function searchFoodsAction(raw: unknown): Promise<Food[]> {
  const user = await getSessionUser();
  if (!user) return [];
  const parsed = searchSchema.safeParse(raw);
  if (!parsed.success) return [];
  return searchFoods(parsed.data.query, parsed.data.group);
}

/** "Começar": optionally adopts the suggested menu, then closes the first-time setup. */
export async function finishSetupAction(useSuggested: unknown): Promise<DietResult> {
  const user = await getSessionUser();
  if (!user) return EXPIRED;
  if (!(await hasMenu(user.id))) return { error: "Registre suas refeições primeiro." };
  if (useSuggested === true) await acceptSuggestion(user.id);
  await completeSetup(user.id);
  return { ok: true };
}

/** Adopts the suggestion computed for the saved menu (outside the first-time setup). */
export async function acceptSuggestionAction(): Promise<DietResult> {
  const user = await getSessionUser();
  if (!user) return EXPIRED;
  return (await acceptSuggestion(user.id)) ? { ok: true } : { error: "Nada para ajustar." };
}

/** "✓ Comi" (done) or undo (clear) for one of today's meals. */
export async function markMealAction(rawMeal: unknown, rawStatus: unknown): Promise<DietResult> {
  const user = await getSessionUser();
  if (!user) return EXPIRED;
  const meal = mealKeySchema.safeParse(rawMeal);
  const status = z.enum(["done", "clear"]).safeParse(rawStatus);
  if (!meal.success || !status.success) return INVALID;
  if (status.data === "done") await markMealDone(user.id, meal.data);
  else await clearMealLog(user.id, meal.data);
  return { ok: true };
}

/** "Alterei": today's meal was eaten differently. */
export async function changeMealAction(rawMeal: unknown, rawItems: unknown): Promise<DietResult> {
  const user = await getSessionUser();
  if (!user) return EXPIRED;
  const meal = mealKeySchema.safeParse(rawMeal);
  const items = z.array(menuItemSchema).max(12).safeParse(rawItems);
  if (!meal.success || !items.success) return INVALID;
  try {
    await saveMealChange(user.id, meal.data, items.data);
  } catch (error) {
    if (error instanceof MenuInvalidError) return INVALID;
    throw error;
  }
  return { ok: true };
}
