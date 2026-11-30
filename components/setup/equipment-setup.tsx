"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Restriction } from "@/lib/schemas/profile";
import { useHydrated } from "@/lib/use-hydrated";
import { CATALOG_BY_SLUG } from "@/lib/training/catalog";
import { EQUIPMENT_LABELS } from "@/lib/training/equipment";
import { generatePlan, nextEquipmentToAsk } from "@/lib/training/plan";
import type { TrainingDays } from "@/lib/training/types";
import type { CatalogExercise, GeneratedPlan } from "@/lib/training/types";
import { saveEquipmentAction } from "@/server/setup-actions";
import { Button } from "@/components/ui/button";
import { EquipmentQuestion } from "./equipment-question";

type Answer = { equipment: string; available: boolean };
type Props = { trainingDays: TrainingDays; restrictions: Restriction[] };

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

/** What replaced what, in plain words, after a "no". */
function describeSubstitutions(plan: GeneratedPlan, equipment: string): string[] {
  const label = EQUIPMENT_LABELS[equipment] ?? equipment;
  const lines = new Map<string, string>();
  for (const day of plan.days) {
    for (const e of day.exercises) {
      const original = e.substituteFor ? CATALOG_BY_SLUG.get(e.substituteFor) : undefined;
      if (original?.equipment !== equipment) continue;
      const entered = CATALOG_BY_SLUG.get(e.slug);
      lines.set(
        `${original.slug}>${e.slug}`,
        `Sem ${label}: entra ${entered?.namePt} no lugar de ${original.namePt} (${e.sets} × ${e.repMin}–${e.repMax}).`,
      );
    }
  }
  return [...lines.values()];
}

/** Step 5 of the setup: which machines the gym has (docs/escopo.md 3.2). Saves, then the page moves on. */
export function EquipmentSetup(props: Props) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [notice, setNotice] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const plan = buildPlan(props, answers);
  const next = askNext(plan, answers);

  function answer(available: boolean) {
    if (!next) return;
    const updated = [...answers, { equipment: next.equipment, available }];
    const updatedPlan = buildPlan(props, updated);
    setAnswers(updated);
    setError(null);
    setNotice(available ? [] : describeSubstitutions(updatedPlan, next.equipment));
    if (askNext(updatedPlan, updated) !== null) return;
    startTransition(async () => {
      const result = await saveEquipmentAction(
        Object.fromEntries(updated.map((a) => [a.equipment, a.available])),
      );
      if ("error" in result) return setError(result.error);
      router.refresh(); // the setup page now shows the diet step
    });
  }

  function back() {
    setAnswers((list) => list.slice(0, -1));
    setNotice([]);
    setError(null);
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
        notice={notice}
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
