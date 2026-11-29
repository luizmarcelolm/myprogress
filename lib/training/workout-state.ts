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
