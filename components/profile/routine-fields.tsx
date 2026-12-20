"use client";

import { ChoiceButton } from "@/components/ui/choice-button";
import { Stepper } from "@/components/ui/stepper";
import { normalizeWeekdays, WEEKDAYS } from "@/lib/training/weekdays";
import type { Draft } from "./draft";

type Props = { draft: Draft; onChange: (patch: Partial<Draft>) => void };

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function RoutineFields({ draft, onChange }: Props) {
  const marked = draft.trainingWeekdays;
  const toggle = (day: number) =>
    onChange({
      trainingWeekdays: marked.includes(day)
        ? marked.filter((d) => d !== day)
        : normalizeWeekdays([...marked, day]),
    });

  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-1 text-base font-medium">Dias de treino</legend>
        <p className="mb-2 text-sm text-muted-foreground">
          Marque os dias em que você treina. Os outros são de descanso.
        </p>
        {/* 4 per row: 7 in one row would be narrower than a finger on a phone. */}
        <div className="grid grid-cols-4 gap-2">
          {WEEKDAYS.map((day) => (
            <ChoiceButton
              key={day.value}
              selected={marked.includes(day.value)}
              aria-label={day.long}
              className="px-0 text-center text-base"
              onClick={() => toggle(day.value)}
            >
              {day.short}
            </ChoiceButton>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted-foreground" data-testid="weekdays-count">
          {plural(marked.length, "dia")} de treino · {plural(7 - marked.length, "dia")} de descanso
        </p>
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
