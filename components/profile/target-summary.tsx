import { Card } from "@/components/ui/card";
import { formatNumber } from "@/lib/format";
import { GOAL_LABELS, type Goal } from "@/lib/nutrition/constants";
import { macroTargets } from "@/lib/nutrition/targets";

/** The headline numbers: profile, daily calories, and protein, fat and carbohydrate. */
export function TargetSummary({
  goal,
  kcal,
  proteinG,
}: {
  goal: Goal;
  kcal: number;
  proteinG: number;
}) {
  const { fatG, carbG } = macroTargets(kcal, proteinG);
  return (
    <Card
      data-testid="targets"
      className="space-y-4 border-primary/40 bg-gradient-to-br from-primary/15 to-card"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-muted-foreground">Meta de hoje</span>
        <span className="rounded-full bg-primary px-3 py-1 text-sm font-bold text-primary-foreground">
          {GOAL_LABELS[goal]}
        </span>
      </div>
      <p className="text-4xl font-extrabold leading-none">
        <span data-testid="target-kcal">≈{formatNumber(kcal, 0)} kcal</span>
        <span className="ml-2 text-base font-normal text-muted-foreground">por dia</span>
      </p>
      <dl className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-background/60 p-2">
          <dt className="text-sm text-muted-foreground">Proteína</dt>
          <dd className="text-lg font-bold" data-testid="target-protein">
            ≈{formatNumber(proteinG, 0)} g
          </dd>
        </div>
        <div className="rounded-xl bg-background/60 p-2">
          <dt className="text-sm text-muted-foreground">Carboidrato</dt>
          <dd className="text-lg font-bold">≈{formatNumber(carbG, 0)} g</dd>
        </div>
        <div className="rounded-xl bg-background/60 p-2">
          <dt className="text-sm text-muted-foreground">Gordura</dt>
          <dd className="text-lg font-bold">≈{formatNumber(fatG, 0)} g</dd>
        </div>
      </dl>
    </Card>
  );
}
