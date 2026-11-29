"use client";

import { ChoiceButton } from "@/components/ui/choice-button";
import { RESTRICTIONS, RESTRICTION_LABELS } from "@/lib/schemas/profile";
import type { Draft } from "./draft";

type Props = { draft: Draft; onChange: (patch: Partial<Draft>) => void };

export function RestrictionFields({ draft, onChange }: Props) {
  function toggle(value: (typeof RESTRICTIONS)[number]) {
    const has = draft.restrictions.includes(value);
    onChange({
      restrictions: has
        ? draft.restrictions.filter((r) => r !== value)
        : [...draft.restrictions, value],
    });
  }
  return (
    <fieldset>
      <legend className="mb-1 text-base font-medium">
        Marque o que incomoda (pode ser nenhum)
      </legend>
      <div className="space-y-2">
        {RESTRICTIONS.map((r) => (
          <ChoiceButton key={r} selected={draft.restrictions.includes(r)} onClick={() => toggle(r)}>
            {RESTRICTION_LABELS[r]}
          </ChoiceButton>
        ))}
      </div>
    </fieldset>
  );
}
