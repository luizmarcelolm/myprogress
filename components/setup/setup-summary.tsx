"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { SuggestionView } from "@/components/diet/suggestion-view";
import { PlanDays, type PlanDayItems } from "@/components/plan/plan-days";
import { TargetSummary } from "@/components/profile/target-summary";
import { Button } from "@/components/ui/button";
import { StateTabs } from "@/components/ui/state-tabs";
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

const TABS = [
  { id: "training", label: "Treino" },
  { id: "meals", label: "Refeições" },
] as const;
type TabId = (typeof TABS)[number]["id"];

/** Step 7: the targets, then the training week and the menu in two tabs. The app recommends, the person confirms. */
export function SetupSummary({ goal, targets, days, proposal, adjustment, foods }: Props) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [tab, setTab] = useState<TabId>("training");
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

  function showMeals() {
    setTab("meals");
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold">Seu plano</h1>
      <TargetSummary goal={goal} kcal={targets.kcal} proteinG={targets.proteinG} />
      <StateTabs label="Seções do plano" tabs={TABS} active={tab} onChange={setTab} />

      {tab === "training" ? (
        <section aria-label="Treino" className="space-y-4">
          {proposal && (
            <p className="text-muted-foreground" data-testid="proposal-note">
              Este plano de {days.length} dias é uma proposta montada a partir do modelo de 5 dias.
              Peça para revisar com quem acompanha seu treino.
            </p>
          )}
          <PlanDays days={days} />
          <Button size="full" disabled={!hydrated} onClick={showMeals}>
            Ver refeições
          </Button>
        </section>
      ) : (
        <section aria-label="Refeições" className="space-y-4">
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
              <p className="text-lg font-semibold">Qual cardápio você quer usar?</p>
              <Button size="full" disabled={!hydrated || pending} onClick={() => start(true)}>
                Usar o cardápio sugerido
              </Button>
              <Button size="full" disabled={!hydrated || pending} onClick={() => start(false)}>
                Manter o meu cardápio
              </Button>
            </div>
          ) : (
            <Button size="full" disabled={!hydrated || pending} onClick={() => start(false)}>
              Começar
            </Button>
          )}
        </section>
      )}
    </div>
  );
}
