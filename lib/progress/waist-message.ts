import { formatNumber } from "@/lib/format";
import type { Goal } from "@/lib/nutrition/constants";
import { idealWaistCm, recommendGoal, waistExcessCm } from "./waist-height";

/** Sentence shown with the profile recommendation (docs/escopo.md 3.2, step 4). */
export function waistMessage(
  waistCm: number,
  heightCm: number,
): { sentence: string; recommended: Goal } {
  const ideal = `${formatNumber(idealWaistCm(heightCm))} cm para ${formatNumber(heightCm / 100, 2, 2)} m`;
  const excess = waistExcessCm(waistCm, heightCm);
  const sentence =
    excess > 0
      ? `Sua cintura está ${formatNumber(excess)} cm acima do ideal (${ideal}).`
      : `Sua cintura está dentro do ideal (${ideal}).`;
  return { sentence, recommended: recommendGoal(waistCm, heightCm) };
}
