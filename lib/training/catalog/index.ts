import type { CatalogExercise } from "../types";
import { LOWER_EXERCISES } from "./lower";
import { PULL_EXERCISES } from "./pull";
import { PUSH_EXERCISES } from "./push";

export const CATALOG: CatalogExercise[] = [
  ...PUSH_EXERCISES,
  ...PULL_EXERCISES,
  ...LOWER_EXERCISES,
];

export const CATALOG_BY_SLUG: ReadonlyMap<string, CatalogExercise> = new Map(
  CATALOG.map((exercise) => [exercise.slug, exercise]),
);
