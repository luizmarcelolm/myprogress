"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useHydrated } from "@/lib/use-hydrated";
import { GOAL_LABELS, type Goal } from "@/lib/nutrition/constants";
import { saveProfileAction } from "@/server/profile-actions";
import { BodyFields } from "./body-fields";
import { draftToInput, emptyDraft, validateStep, type Draft, type StepId } from "./draft";
import { Recommendation, useRecommendation } from "./goal-fields";
import { RestrictionFields } from "./restriction-fields";
import { RoutineFields } from "./routine-fields";

// Step 5 (equipment) is rendered by the setup page once the profile is saved.
const TOTAL_STEPS = 5;

const STEPS: { id: StepId | "goal"; title: string }[] = [
  { id: "body", title: "Seus dados" },
  { id: "restrictions", title: "Restrições" },
  { id: "routine", title: "Rotina de treino" },
  { id: "goal", title: "Seu perfil" },
];

/** First-time setup, steps 1 to 4 of docs/escopo.md section 3.2. */
export function SetupWizard() {
  const router = useRouter();
  const hydrated = useHydrated();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const recommendation = useRecommendation(draft);

  const patch = (change: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...change }));
    setError(null);
  };

  const current = STEPS[step];

  function next() {
    if (!current || current.id === "goal") return;
    const problem = validateStep(current.id, draft);
    if (problem) return setError(problem);
    setError(null);
    setStep(step + 1);
  }

  function choose(goal: Goal) {
    const input = draftToInput({ ...draft, goal });
    if (!input) return setError("Confira os dados dos passos anteriores.");
    startTransition(async () => {
      const result = await saveProfileAction(input);
      if ("error" in result) return setError(result.error);
      // The setup page now renders the next step (equipment) on the server.
      router.refresh();
    });
  }

  const other: Goal | null = recommendation
    ? recommendation.recommended === "recomposition"
      ? "muscle_gain"
      : "recomposition"
    : null;

  return (
    <div className="space-y-5">
      <p className="text-muted-foreground">
        Passo {step + 1} de {TOTAL_STEPS}
      </p>
      <h1 className="text-3xl font-bold">{current?.title}</h1>

      <fieldset disabled={!hydrated || pending} className="space-y-5">
        {current?.id === "body" && <BodyFields draft={draft} onChange={patch} />}
        {current?.id === "restrictions" && <RestrictionFields draft={draft} onChange={patch} />}
        {current?.id === "routine" && <RoutineFields draft={draft} onChange={patch} />}
        {current?.id === "goal" && <Recommendation draft={draft} />}

        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}

        {current?.id === "goal" && recommendation && other ? (
          <div className="space-y-3">
            <Button size="full" onClick={() => choose(recommendation.recommended)}>
              Concordo
            </Button>
            <Button size="full" variant="secondary" onClick={() => choose(other)}>
              Prefiro outro ({GOAL_LABELS[other]})
            </Button>
          </div>
        ) : (
          <Button size="full" onClick={next}>
            Continuar
          </Button>
        )}
        {step > 0 && (
          <Button size="full" variant="ghost" onClick={() => setStep(step - 1)}>
            Voltar
          </Button>
        )}
      </fieldset>
    </div>
  );
}
