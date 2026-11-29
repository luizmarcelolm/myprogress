"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseDecimal } from "@/lib/profile/decimal";
import { savePlateWeightAction } from "@/server/workout-actions";

/** Asked once: machines and cables go up "one plate" at a time (docs/escopo.md 4.5). */
export function PlatePrompt({ onSaved }: { onSaved: (kg: number) => void }) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save() {
    const kg = parseDecimal(text);
    if (Number.isNaN(kg)) return setError("Informe o peso da placa em kg.");
    startTransition(async () => {
      const result = await savePlateWeightAction(kg);
      if ("error" in result) return setError(result.error);
      onSaved(kg);
    });
  }

  return (
    <Card className="space-y-3" data-testid="plate-prompt">
      <p className="text-xl font-semibold">Quanto pesa cada placa das máquinas?</p>
      <p className="text-muted-foreground">
        O app sobe a carga de uma placa por vez. Você só informa isso uma vez.
      </p>
      <div>
        <Label htmlFor="plate">Peso de uma placa (kg)</Label>
        <Input
          id="plate"
          inputMode="decimal"
          placeholder="5"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError(null);
          }}
        />
      </div>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <Button size="full" disabled={pending} onClick={save}>
        Salvar
      </Button>
    </Card>
  );
}
