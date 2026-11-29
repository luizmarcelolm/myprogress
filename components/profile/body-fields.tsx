"use client";

import { ChoiceButton } from "@/components/ui/choice-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ACTIVITY_LEVELS } from "@/lib/nutrition/constants";
import { todayInSaoPaulo } from "@/lib/profile/age";
import type { Draft } from "./draft";

type Props = { draft: Draft; onChange: (patch: Partial<Draft>) => void };

const SEXES = [
  { value: "male", label: "Masculino" },
  { value: "female", label: "Feminino" },
] as const;

export function BodyFields({ draft, onChange }: Props) {
  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-1 text-base font-medium">Sexo</legend>
        <div className="grid grid-cols-2 gap-3">
          {SEXES.map((s) => (
            <ChoiceButton
              key={s.value}
              selected={draft.sex === s.value}
              onClick={() => onChange({ sex: s.value })}
            >
              {s.label}
            </ChoiceButton>
          ))}
        </div>
      </fieldset>

      <div>
        <Label htmlFor="birthDate">Data de nascimento</Label>
        <Input
          id="birthDate"
          type="date"
          max={todayInSaoPaulo()}
          value={draft.birthDate}
          onChange={(e) => onChange({ birthDate: e.target.value })}
        />
      </div>

      <div className="grid grid-cols-3 gap-3">
        {(
          [
            ["heightCm", "Altura (cm)", "165"],
            ["weightKg", "Peso (kg)", "65,4"],
            ["waistCm", "Cintura (cm)", "90"],
          ] as const
        ).map(([key, label, placeholder]) => (
          <div key={key}>
            <Label htmlFor={key}>{label}</Label>
            <Input
              id={key}
              inputMode="decimal"
              autoComplete="off"
              placeholder={placeholder}
              value={draft[key]}
              onChange={(e) => onChange({ [key]: e.target.value })}
            />
          </div>
        ))}
      </div>

      <fieldset>
        <legend className="mb-1 text-base font-medium">Nível de atividade</legend>
        <div className="space-y-2">
          {ACTIVITY_LEVELS.map((level) => (
            <ChoiceButton
              key={level.factor}
              selected={draft.activityFactor === level.factor}
              onClick={() => onChange({ activityFactor: level.factor })}
            >
              {level.label}
              <span className="block text-base font-normal text-muted-foreground">
                {level.hint}
              </span>
            </ChoiceButton>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
