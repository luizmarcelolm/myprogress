import { Card } from "@/components/ui/card";
import { formatNumber } from "@/lib/format";
import { GOAL_LABELS, type Goal } from "@/lib/nutrition/constants";

/** The headline numbers: profile, daily calories and daily protein. */
export function TargetSummary({
  goal,
  kcal,
  proteinG,
}: {
  goal: Goal;
  kcal: number;
  proteinG: number;
}) {
  return (
    <Card data-testid="targets">
      <p className="text-2xl font-bold">{GOAL_LABELS[goal]}</p>
      <p className="mt-2 text-xl">
        <span data-testid="target-kcal">≈{formatNumber(kcal, 0)} kcal</span> por dia
      </p>
      <p className="text-xl">
        <span data-testid="target-protein">≈{formatNumber(proteinG, 0)} g</span> de proteína por dia
      </p>
    </Card>
  );
}
