"use client";

import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
};

/** The app-wide "- / +" control. */
export function Stepper({ label, unit, value, min, max, step, onChange }: Props) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-3">
      <Button
        type="button"
        variant="secondary"
        aria-label={`Diminuir ${label}`}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - step))}
      >
        <Minus aria-hidden className="size-6" />
      </Button>
      <p className="min-w-28 text-center text-2xl font-bold" aria-live="polite">
        {value} {unit}
      </p>
      <Button
        type="button"
        variant="secondary"
        aria-label={`Aumentar ${label}`}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + step))}
      >
        <Plus aria-hidden className="size-6" />
      </Button>
    </div>
  );
}
