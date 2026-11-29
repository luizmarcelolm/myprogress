"use client";

import { ChoiceButton } from "@/components/ui/choice-button";
import { GOAL_LABELS, type Goal } from "@/lib/nutrition/constants";
import { waistMessage } from "@/lib/progress/waist-message";
import { draftToRaw, type Draft } from "./draft";

/** Recommendation from the waist-to-height ratio, or null while the numbers are not valid yet. */
export function useRecommendation(draft: Draft) {
  const { waistCm, heightCm } = draftToRaw(draft);
  if (waistCm === undefined || heightCm === undefined) return null;
  return waistMessage(waistCm, heightCm);
}

export function Recommendation({ draft }: { draft: Draft }) {
  const rec = useRecommendation(draft);
  if (!rec) return null;
  return (
    <p className="text-xl" data-testid="recommendation">
      {rec.sentence} Recomendamos <strong>{GOAL_LABELS[rec.recommended]}</strong>.
    </p>
  );
}

const GOALS: Goal[] = ["recomposition", "muscle_gain"];

/** Two-button picker used by the edit screen. */
export function GoalPicker({
  draft,
  onChange,
}: {
  draft: Draft;
  onChange: (patch: Partial<Draft>) => void;
}) {
  return (
    <div className="space-y-3">
      <Recommendation draft={draft} />
      <fieldset>
        <legend className="sr-only">Perfil</legend>
        <div className="grid grid-cols-2 gap-3">
          {GOALS.map((g) => (
            <ChoiceButton key={g} selected={draft.goal === g} onClick={() => onChange({ goal: g })}>
              {GOAL_LABELS[g]}
            </ChoiceButton>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
