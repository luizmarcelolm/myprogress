import type { Goal } from "@/lib/nutrition/constants";

/** Waist-to-height ratio target of 0.5 (Ashwell et al., 2012; docs/escopo.md 6.5). */
export const WAIST_HEIGHT_TARGET = 0.5;

export function waistHeightRatio(waistCm: number, heightCm: number): number {
  return waistCm / heightCm;
}

/** Ideal waist: half the height. */
export function idealWaistCm(heightCm: number): number {
  return heightCm * WAIST_HEIGHT_TARGET;
}

/** Centimetres above the ideal waist (negative when below it). */
export function waistExcessCm(waistCm: number, heightCm: number): number {
  return waistCm - idealWaistCm(heightCm);
}

/**
 * Initial profile recommendation: a ratio of 0.50 or less points to muscle gain
 * (docs/escopo.md 6.5); above 0.50, recomposition (9.1: 91/165 = 0.55 -> recomposition).
 */
export function recommendGoal(waistCm: number, heightCm: number): Goal {
  return waistHeightRatio(waistCm, heightCm) <= WAIST_HEIGHT_TARGET
    ? "muscle_gain"
    : "recomposition";
}
