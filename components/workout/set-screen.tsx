"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { ExercisePhoto } from "@/components/plan/exercise-photo";
import { Button } from "@/components/ui/button";
import { ChoiceButton } from "@/components/ui/choice-button";
import { Input } from "@/components/ui/input";
import { Stepper } from "@/components/ui/stepper";
import { formatNumber } from "@/lib/format";
import { parseDecimal } from "@/lib/profile/decimal";
import { EFFORT_LABELS, type Effort } from "@/lib/training/progression";
import type { SetSuggestion } from "@/lib/training/set-suggestion";
import type { ExerciseInfo } from "@/lib/training/workout-types";

export type SetResult = { weightKg: number; reps: number; effort: Effort };

type Props = {
  exercise: ExerciseInfo;
  setNumber: number;
  totalSets: number;
  repMin: number;
  repMax: number;
  suggestion: SetSuggestion;
  /** Size of one load step; 0 for body weight. */
  step: number;
  canSwap: boolean;
  onDone: (result: SetResult) => void;
  onInfo: () => void;
  onSwap: () => void;
};

const EFFORTS: Effort[] = ["easy", "on_point", "hard"];
const round = (n: number) => Math.round(n * 100) / 100;

/** One set: load and repetitions already filled in, effort, and a big "Feito". */
export function SetScreen(props: Props) {
  const { exercise, setNumber, totalSets, repMin, repMax, suggestion, step } = props;
  const bodyweight = step === 0;
  const [weightText, setWeightText] = useState(
    suggestion.weightKg === null ? "" : formatNumber(suggestion.weightKg, 2),
  );
  const [reps, setReps] = useState(suggestion.reps);
  const [effort, setEffort] = useState<Effort>("on_point");

  const weight = bodyweight ? 0 : parseDecimal(weightText);
  const weightOk = !Number.isNaN(weight);
  const nudge = (direction: 1 | -1) => {
    const base = weightOk ? weight : 0;
    setWeightText(formatNumber(Math.max(0, round(base + direction * step)), 2));
  };

  return (
    <div className="space-y-4">
      <ExercisePhoto slug={exercise.slug} alt={exercise.namePt} priority />
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold" data-testid="exercise-name">
            {exercise.namePt}
          </h1>
          <p className="text-xl" data-testid="set-label">
            Série {setNumber} de {totalSets}
          </p>
          <p className="text-muted-foreground">
            {repMin}–{repMax} repetições
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="secondary" aria-label="Instruções" onClick={props.onInfo}>
            ⓘ
          </Button>
          {props.canSwap && (
            <Button variant="secondary" onClick={props.onSwap}>
              Trocar
            </Button>
          )}
        </div>
      </div>

      {suggestion.calibrating && suggestion.weightKg === null && (
        <p className="text-muted-foreground" data-testid="calibration-hint">
          Primeiro treino deste exercício: escolha uma carga que dê para fazer {repMax} repetições
          com folga.
        </p>
      )}

      {bodyweight ? (
        <p className="text-xl font-semibold">Peso do corpo</p>
      ) : (
        <div>
          <label htmlFor="weight" className="mb-1 block text-base font-medium">
            {exercise.equipment === "dumbbell" ? "Carga por halter (kg)" : "Carga (kg)"}
          </label>
          <div className="flex items-center gap-3">
            <Button variant="secondary" aria-label="Diminuir carga" onClick={() => nudge(-1)}>
              <Minus aria-hidden className="size-6" />
            </Button>
            <Input
              id="weight"
              inputMode="decimal"
              className="text-center text-2xl font-bold"
              value={weightText}
              onChange={(e) => setWeightText(e.target.value)}
            />
            <Button variant="secondary" aria-label="Aumentar carga" onClick={() => nudge(1)}>
              <Plus aria-hidden className="size-6" />
            </Button>
          </div>
        </div>
      )}

      <Stepper
        label="repetições"
        unit="reps"
        value={reps}
        min={1}
        max={99}
        step={1}
        onChange={setReps}
      />

      <fieldset>
        <legend className="mb-1 text-base font-medium">Como foi?</legend>
        <div className="grid grid-cols-3 gap-2">
          {EFFORTS.map((e) => (
            <ChoiceButton
              key={e}
              selected={effort === e}
              className="text-center"
              onClick={() => setEffort(e)}
            >
              {EFFORT_LABELS[e]}
            </ChoiceButton>
          ))}
        </div>
      </fieldset>

      <Button
        size="full"
        className="min-h-16 text-2xl"
        disabled={!weightOk}
        onClick={() => props.onDone({ weightKg: weight, reps, effort })}
      >
        Feito
      </Button>
    </div>
  );
}
