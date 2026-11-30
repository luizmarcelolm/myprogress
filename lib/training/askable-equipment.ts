import { CATALOG } from "./catalog";
import { isAlwaysAvailable } from "./equipment";

/** Every piece of equipment a gym may lack (the ones the app never asks about are left out). */
export const ASKABLE_EQUIPMENT: readonly string[] = [
  ...new Set(CATALOG.map((exercise) => exercise.equipment).filter((e) => !isAlwaysAvailable(e))),
];

/** An exercise that uses the piece of equipment, to show its photo. */
export function exampleExerciseSlug(equipment: string): string | undefined {
  return CATALOG.find((exercise) => exercise.equipment === equipment)?.slug;
}
