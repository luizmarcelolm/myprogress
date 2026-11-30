import type { LoggedSet, WorkoutSlot } from "./workout-types";

export type SlotProgress = { done: number; complete: boolean };

export function slotProgress(slot: WorkoutSlot, logged: readonly LoggedSet[]): SlotProgress {
  const done = logged.filter((s) => s.planExerciseId === slot.planExerciseId).length;
  return { done, complete: done >= slot.sets };
}

/** Index of the first exercise with sets left, or -1 when the whole workout is done. */
export function currentSlotIndex(
  slots: readonly WorkoutSlot[],
  logged: readonly LoggedSet[],
): number {
  return slots.findIndex((slot) => !slotProgress(slot, logged).complete);
}

/**
 * Exercise being done in a slot: the one chosen with "Trocar", else the one of the last set
 * already logged there (so a reload keeps the swap), else the planned one.
 */
export function exerciseForSlot(
  slot: WorkoutSlot,
  logged: readonly LoggedSet[],
  choice: string | undefined,
): string {
  if (choice) return choice;
  const last = logged.filter((s) => s.planExerciseId === slot.planExerciseId).at(-1);
  return last?.exerciseId ?? (slot.optionIds[0] as string);
}

/** Merges sources of logged sets (server, phone queue, this screen) without repeating a set. */
export function mergeLogged(...lists: readonly (readonly LoggedSet[])[]): LoggedSet[] {
  const byId = new Map<string, LoggedSet>();
  for (const list of lists) for (const set of list) byId.set(set.id, set);
  return [...byId.values()].sort((a, b) => a.setNumber - b.setNumber);
}

/** Exercises that still have sets to do. */
export function pendingCount(slots: readonly WorkoutSlot[], logged: readonly LoggedSet[]): number {
  return slots.filter((slot) => !slotProgress(slot, logged).complete).length;
}

/**
 * Order the exercises will be done in: the ones skipped ("Pular", machine in use) go to the end,
 * in the order they were skipped; the rest keep the plan order.
 */
export function orderSlots(
  slots: readonly WorkoutSlot[],
  skipped: readonly string[],
): WorkoutSlot[] {
  const rank = new Map(skipped.map((id, position) => [id, position]));
  const rankOf = (slot: WorkoutSlot) => rank.get(slot.planExerciseId) ?? 0;
  const kept = slots.filter((slot) => !rank.has(slot.planExerciseId));
  const moved = slots.filter((slot) => rank.has(slot.planExerciseId));
  return [...kept, ...moved.sort((a, b) => rankOf(a) - rankOf(b))];
}

/** Adds an exercise to the end of the skipped list (skipping it again sends it to the very end). */
export function skipSlot(skipped: readonly string[], planExerciseId: string): string[] {
  return [...skipped.filter((id) => id !== planExerciseId), planExerciseId];
}

/** Reads the skipped list saved on the phone; anything unexpected becomes "nothing skipped". */
export function parseSkipped(raw: string | null): string[] {
  try {
    const value: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(value) && value.every((id) => typeof id === "string") ? value : [];
  } catch {
    return [];
  }
}
