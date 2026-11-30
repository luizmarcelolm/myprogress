"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Restriction } from "@/lib/schemas/profile";
import { useHydrated } from "@/lib/use-hydrated";
import { CATALOG_BY_SLUG } from "@/lib/training/catalog";
import { generatePlan, nextEquipmentToAsk } from "@/lib/training/plan";
import { listSubstitutions, type Substitution } from "@/lib/training/substitutions";
import type { TrainingDays } from "@/lib/training/types";
import type { CatalogExercise, GeneratedPlan } from "@/lib/training/types";
import { saveEquipmentAction } from "@/server/setup-actions";
import { Button } from "@/components/ui/button";
import { EquipmentQuestion } from "./equipment-question";
import { SubstitutionReview } from "./substitution-review";

type Answer = { equipment: string; available: boolean };
type Props = { trainingDays: TrainingDays; restrictions: Restriction[] };
type Review = { equipment: string; substitutions: Substitution[] };

const TOTAL_STEPS = 6;

function buildPlan(props: Props, answers: Answer[]): GeneratedPlan {
  return generatePlan({
    trainingDays: props.trainingDays,
    restrictions: props.restrictions,
    unavailableEquipment: new Set(answers.filter((a) => !a.available).map((a) => a.equipment)),
    catalog: CATALOG_BY_SLUG,
  });
}

const askNext = (plan: GeneratedPlan, answers: Answer[]) =>
  nextEquipmentToAsk(plan, CATALOG_BY_SLUG, new Set(answers.map((a) => a.equipment)));

/**
 * Step 5 of the setup: which machines the gym has (docs/escopo.md 3.2). A "Não" first shows the
 * exercise that takes its place; only after "Continuar" comes the next machine. Saves at the end,
 * then the page moves on.
 */
export function EquipmentSetup(props: Props) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [review, setReview] = useState<Review | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const plan = buildPlan(props, answers);
  const next = askNext(plan, answers);

  /** Nothing left to ask: save, and the page then shows the diet step. */
  function saveIfDone(given: Answer[]) {
    if (askNext(buildPlan(props, given), given) !== null) return;
    startTransition(async () => {
      const result = await saveEquipmentAction(
        Object.fromEntries(given.map((a) => [a.equipment, a.available])),
      );
      if ("error" in result) return setError(result.error);
      router.refresh();
    });
  }

  function answer(available: boolean) {
    if (!next) return;
    const updated = [...answers, { equipment: next.equipment, available }];
    const substitutions = available
      ? []
      : listSubstitutions(buildPlan(props, updated), next.equipment, CATALOG_BY_SLUG);
    setAnswers(updated);
    setError(null);
    if (substitutions.length > 0) return setReview({ equipment: next.equipment, substitutions });
    saveIfDone(updated);
  }

  function continueAfterReview() {
    setReview(null);
    saveIfDone(answers);
  }

  function back() {
    setAnswers((list) => list.slice(0, -1));
    setReview(null);
    setError(null);
  }

  if (review) {
    return (
      <div className="space-y-5">
        <p className="text-muted-foreground">Passo 5 de {TOTAL_STEPS}</p>
        <SubstitutionReview
          equipment={review.equipment}
          substitutions={review.substitutions}
          disabled={!hydrated || pending}
          onContinue={continueAfterReview}
          onBack={back}
        />
      </div>
    );
  }

  if (next === null) {
    // Last answer given: saving, then the page moves on.
    return (
      <div className="space-y-4">
        {error ? (
          <>
            <p role="alert" className="text-destructive">
              {error}
            </p>
            <Button size="full" variant="secondary" onClick={back}>
              Voltar
            </Button>
          </>
        ) : (
          <p className="text-muted-foreground">Salvando...</p>
        )}
      </div>
    );
  }

  const exercise = CATALOG_BY_SLUG.get(next.exerciseSlug) as CatalogExercise;
  const afterYes = askNext(plan, [...answers, { equipment: next.equipment, available: true }]);
  return (
    <div className="space-y-5">
      <p className="text-muted-foreground">Passo 5 de {TOTAL_STEPS}</p>
      <h1 className="text-3xl font-bold">Equipamentos da academia</h1>
      <EquipmentQuestion
        equipment={next.equipment}
        exercise={exercise}
        preloadSlug={afterYes?.exerciseSlug ?? null}
        disabled={!hydrated || pending}
        onAnswer={answer}
      />
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      {answers.length > 0 && (
        <Button size="full" variant="ghost" disabled={!hydrated || pending} onClick={back}>
          Voltar
        </Button>
      )}
    </div>
  );
}
