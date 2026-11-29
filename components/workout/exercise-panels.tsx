"use client";

import { ExercisePhoto } from "@/components/plan/exercise-photo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { ExerciseInfo } from "@/lib/training/workout-types";

/** ⓘ: how to do the exercise, with the end position photo. */
export function InfoPanel({ exercise, onClose }: { exercise: ExerciseInfo; onClose: () => void }) {
  return (
    <Card className="space-y-3" data-testid="info-panel">
      <h2 className="text-xl font-bold">{exercise.namePt}</h2>
      <ExercisePhoto slug={exercise.slug} alt={`${exercise.namePt}, posição final`} index={1} />
      <ol className="list-decimal space-y-2 pl-6">
        {exercise.instructionsPt.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <Button size="full" variant="secondary" onClick={onClose}>
        Fechar
      </Button>
    </Card>
  );
}

/** Trocar: the planned exercise and its substitutes (same muscle and movement), e.g. machine taken. */
export function SwapPanel({
  options,
  currentId,
  onPick,
  onClose,
}: {
  options: ExerciseInfo[];
  currentId: string;
  onPick: (exerciseId: string) => void;
  onClose: () => void;
}) {
  return (
    <Card className="space-y-3" data-testid="swap-panel">
      <h2 className="text-xl font-bold">Trocar exercício</h2>
      <ul className="space-y-2">
        {options.map((option) => (
          <li key={option.id}>
            <Button
              size="full"
              variant={option.id === currentId ? "default" : "secondary"}
              className="justify-start text-left"
              onClick={() => onPick(option.id)}
            >
              {option.namePt}
              {option.id === currentId && " (atual)"}
            </Button>
          </li>
        ))}
      </ul>
      <Button size="full" variant="ghost" onClick={onClose}>
        Voltar
      </Button>
    </Card>
  );
}
