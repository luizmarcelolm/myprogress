"use client";

import { ChoiceButton } from "@/components/ui/choice-button";
import { Stepper } from "@/components/ui/stepper";
import type { Draft } from "./draft";

type Props = { draft: Draft; onChange: (patch: Partial<Draft>) => void };

const DAYS = [3, 4, 5] as const;

export function RoutineFields({ draft, onChange }: Props) {
  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-1 text-base font-medium">Dias de treino por semana</legend>
        <div className="grid grid-cols-3 gap-3">
          {DAYS.map((d) => (
            <ChoiceButton
              key={d}
              selected={draft.trainingDays === d}
              className="text-center text-2xl"
              onClick={() => onChange({ trainingDays: d })}
            >
              {d}
            </ChoiceButton>
          ))}
        </div>
      </fieldset>
      <div>
        <p className="mb-2 text-base font-medium">Minutos por treino</p>
        <Stepper
          label="minutos por treino"
          unit="min"
          value={draft.minutesPerSession}
          min={30}
          max={120}
          step={5}
          onChange={(minutesPerSession) => onChange({ minutesPerSession })}
        />
      </div>
    </div>
  );
}
