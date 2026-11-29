"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { useHydrated } from "@/lib/use-hydrated";
import type { ProfileInput } from "@/lib/schemas/profile";
import { saveProfileAction } from "@/server/profile-actions";
import { BodyFields } from "./body-fields";
import { draftFromInput, draftToInput, validateStep, type Draft } from "./draft";
import { GoalPicker } from "./goal-fields";
import { RestrictionFields } from "./restriction-fields";
import { RoutineFields } from "./routine-fields";

/** Edits everything from the setup in one screen. Weight and waist are saved as today's measurement. */
export function ProfileEditForm({ initial }: { initial: ProfileInput }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [draft, setDraft] = useState<Draft>(() => draftFromInput(initial));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const patch = (change: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...change }));
    setError(null);
  };

  function save() {
    const problem =
      validateStep("body", draft) ??
      validateStep("restrictions", draft) ??
      validateStep("routine", draft);
    const input = draftToInput(draft);
    if (problem || !input) return setError(problem ?? "Escolha o perfil.");
    startTransition(async () => {
      const result = await saveProfileAction(input);
      if ("error" in result) return setError(result.error);
      router.push("/perfil");
      router.refresh();
    });
  }

  return (
    <fieldset disabled={!hydrated || pending} className="space-y-4">
      <Card>
        <CardTitle>Dados</CardTitle>
        <BodyFields draft={draft} onChange={patch} />
      </Card>
      <Card>
        <CardTitle>Restrições</CardTitle>
        <RestrictionFields draft={draft} onChange={patch} />
      </Card>
      <Card>
        <CardTitle>Rotina de treino</CardTitle>
        <RoutineFields draft={draft} onChange={patch} />
      </Card>
      <Card>
        <CardTitle>Perfil</CardTitle>
        <GoalPicker draft={draft} onChange={patch} />
      </Card>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <Button size="full" onClick={save}>
        Salvar
      </Button>
    </fieldset>
  );
}
