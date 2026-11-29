"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { SuggestionView } from "@/components/diet/suggestion-view";
import { PlanDays, type PlanDayItems } from "@/components/plan/plan-days";
import { TargetSummary } from "@/components/profile/target-summary";
import { Button } from "@/components/ui/button";
import type { Goal } from "@/lib/nutrition/constants";
import type { Food } from "@/lib/nutrition/foods";
import type { Adjustment, Targets } from "@/lib/nutrition/menu-adjust";
import { useHydrated } from "@/lib/use-hydrated";
import { finishSetupAction } from "@/server/diet-actions";

type Props = {
  goal: Goal;
  targets: Targets;
  days: PlanDayItems[];
  proposal: boolean;
  adjustment: Adjustment;
  foods: Food[];
};

/** Step 7: the targets, the training week and the menu suggestion. The app recommends, the person confirms. */
export function SetupSummary({ goal, targets, days, proposal, adjustment, foods }: Props) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const hasChanges = adjustment.changes.length > 0;

  function start(useSuggested: boolean) {
    startTransition(async () => {
      const result = await finishSetupAction(useSuggested);
      if ("error" in result) return setError(result.error);
      router.replace("/hoje");
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold">Seu plano</h1>
      <TargetSummary goal={goal} kcal={targets.kcal} proteinG={targets.proteinG} />
      <h2 className="text-2xl font-bold">Treino</h2>
      {proposal && (
        <p className="text-muted-foreground" data-testid="proposal-note">
          Este plano de {days.length} dias é uma proposta montada a partir do modelo de 5 dias. Peça
          para revisar com quem acompanha seu treino.
        </p>
      )}
      <PlanDays days={days} />
      <h2 className="text-2xl font-bold">Cardápio</h2>
      <SuggestionView
        adjustment={adjustment}
        foods={new Map(foods.map((f) => [f.id, f]))}
        targets={targets}
      />
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      {hasChanges ? (
        <div className="space-y-3">
          <Button size="full" disabled={!hydrated || pending} onClick={() => start(true)}>
            Começar com o cardápio sugerido
          </Button>
          <Button
            size="full"
            variant="secondary"
            disabled={!hydrated || pending}
            onClick={() => start(false)}
          >
            Começar com o meu cardápio
          </Button>
        </div>
      ) : (
        <Button size="full" disabled={!hydrated || pending} onClick={() => start(false)}>
          Começar
        </Button>
      )}
    </div>
  );
}
