"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseDecimal } from "@/lib/profile/decimal";
import { useHydrated } from "@/lib/use-hydrated";
import { saveWeighInAction } from "@/server/progress-actions";

type Props = { needWeight: boolean; needWaist: boolean; late: boolean };

/** "Pesagem da semana": weight and waist together, once a week on Sunday. Disappears once filled in. */
export function WeighInCard({ needWeight, needWaist, late }: Props) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [weight, setWeight] = useState("");
  const [waist, setWaist] = useState("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  if (saved || (!needWeight && !needWaist)) return null;

  function save() {
    const weightKg = needWeight ? parseDecimal(weight) : undefined;
    const waistCm = needWaist && waist.trim() !== "" ? parseDecimal(waist) : undefined;
    if (needWeight && (weightKg === undefined || Number.isNaN(weightKg)))
      return setError("Informe o peso em kg.");
    if (!needWeight && (waistCm === undefined || Number.isNaN(waistCm)))
      return setError("Informe a cintura em cm.");
    if (waistCm !== undefined && Number.isNaN(waistCm)) return setError("Informe a cintura em cm.");
    setError(null);
    setSaved(true); // optimistic: the card goes away now, the save happens in the background
    startTransition(async () => {
      const result = await saveWeighInAction({
        ...(weightKg !== undefined ? { weightKg } : {}),
        ...(waistCm !== undefined ? { waistCm } : {}),
      });
      if ("error" in result) {
        setSaved(false);
        return setError(result.error);
      }
      router.refresh();
    });
  }

  return (
    <Card data-testid="weigh-in-card" className="space-y-2 p-4">
      <div className="flex items-end gap-2">
        {needWeight && (
          <div className="min-w-0 flex-1">
            <Label htmlFor="weight-today">Peso (kg)</Label>
            <Input
              id="weight-today"
              inputMode="decimal"
              placeholder="65,4"
              autoComplete="off"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
            />
          </div>
        )}
        {needWaist && (
          <div className="min-w-0 flex-1">
            <Label htmlFor="waist-today">Cintura (cm)</Label>
            <Input
              id="waist-today"
              inputMode="decimal"
              placeholder="90"
              autoComplete="off"
              value={waist}
              onChange={(e) => setWaist(e.target.value)}
            />
          </div>
        )}
        <Button disabled={!hydrated} onClick={save}>
          Salvar
        </Button>
      </div>
      <p className="font-semibold">
        {late ? "Faltou a pesagem de domingo. Registre agora." : "Pesagem de domingo"}
      </p>
      <p className="text-sm text-muted-foreground">
        {needWeight
          ? "Peso: de manhã, depois do banheiro e antes de comer."
          : "Cintura: na altura do umbigo, no fim de uma expiração normal, com a mesma fita."}
      </p>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
    </Card>
  );
}
