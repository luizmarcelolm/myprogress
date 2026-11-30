"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ExercisePhoto } from "@/components/plan/exercise-photo";
import { Button } from "@/components/ui/button";
import { ChoiceButton } from "@/components/ui/choice-button";
import { useHydrated } from "@/lib/use-hydrated";
import { ASKABLE_EQUIPMENT, exampleExerciseSlug } from "@/lib/training/askable-equipment";
import { EQUIPMENT_LABELS } from "@/lib/training/equipment";
import { saveEquipmentSettingsAction } from "@/server/equipment-actions";

type Message = { text: string; error: boolean };

/** One row per piece of equipment: "Tem" or "Não tem". Equipment never answered counts as "Tem". */
export function EquipmentSettings({ initial }: { initial: Record<string, boolean> }) {
  const hydrated = useHydrated();
  const [answers, setAnswers] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(ASKABLE_EQUIPMENT.map((name) => [name, initial[name] ?? true])),
  );
  const [message, setMessage] = useState<Message | null>(null);
  const [pending, startTransition] = useTransition();

  function save() {
    setMessage(null);
    startTransition(async () => {
      const result = await saveEquipmentSettingsAction(answers);
      if ("error" in result) return setMessage({ text: result.error, error: true });
      setMessage({
        text: result.planRebuilt
          ? "Equipamentos salvos. O treino foi remontado."
          : "Equipamentos salvos. Nada mudou no treino.",
        error: false,
      });
    });
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-3" data-testid="equipment-list">
        {ASKABLE_EQUIPMENT.map((name) => {
          const slug = exampleExerciseSlug(name);
          const has = answers[name] ?? true;
          return (
            <li key={name} className="space-y-2 rounded-2xl border bg-card p-3">
              <div className="flex items-center gap-3">
                {slug && (
                  <ExercisePhoto slug={slug} alt="" className="h-16 w-24 shrink-0 object-cover" />
                )}
                <p className="font-semibold">{EQUIPMENT_LABELS[name] ?? name}</p>
              </div>
              <div
                className="grid grid-cols-2 gap-2"
                role="group"
                aria-label={EQUIPMENT_LABELS[name]}
              >
                <ChoiceButton
                  selected={has}
                  className="min-h-12 text-center"
                  onClick={() => setAnswers((a) => ({ ...a, [name]: true }))}
                >
                  Tem
                </ChoiceButton>
                <ChoiceButton
                  selected={!has}
                  className="min-h-12 text-center"
                  onClick={() => setAnswers((a) => ({ ...a, [name]: false }))}
                >
                  Não tem
                </ChoiceButton>
              </div>
            </li>
          );
        })}
      </ul>
      {message && (
        <p
          role={message.error ? "alert" : "status"}
          className={message.error ? "text-destructive" : "text-primary"}
        >
          {message.text}
        </p>
      )}
      <Button size="full" disabled={!hydrated || pending} onClick={save}>
        Salvar equipamentos
      </Button>
      <Button asChild size="full" variant="secondary">
        <Link href="/plano">Ver o plano</Link>
      </Button>
    </div>
  );
}
