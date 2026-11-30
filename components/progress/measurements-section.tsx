"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeasurementHistory } from "@/components/progress/measurement-history";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SectionCard } from "@/components/ui/section-card";
import { formatNumber } from "@/lib/format";
import { parseDecimal } from "@/lib/profile/decimal";
import { useHydrated } from "@/lib/use-hydrated";
import { cn } from "@/lib/utils";
import { saveMeasurementAction } from "@/server/progress-actions";
import type { MeasurementRow } from "@/server/weigh-in";

type Props = {
  rows: MeasurementRow[];
  today: string;
  needWeight: boolean;
  needWaist: boolean;
};

function Status({ label, pending, testId }: { label: string; pending: boolean; testId: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span>{label}</span>
      <span
        data-testid={testId}
        className={`rounded-full px-3 py-1 text-sm font-semibold ${
          pending ? "bg-warning text-warning-foreground" : "bg-primary text-primary-foreground"
        }`}
      >
        {pending ? "Pendente" : "✓ Registrado"}
      </span>
    </div>
  );
}

/**
 * Medidas: the one place to register or fix the weight and the waist of any day. Both are measured
 * once a week, on Sunday morning (docs/escopo.md 6.1); height is only changed in Editar dados.
 * The form is open only while the week's weight or waist is missing; once everything is in, it
 * stays behind "Corrigir ou registrar outro dia" and the section shows the statuses and the list.
 */
export function MeasurementsSection({ rows, today, needWeight, needWaist }: Props) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [date, setDate] = useState(today);
  const [weight, setWeight] = useState("");
  const [waist, setWaist] = useState("");
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [manual, setManual] = useState(false); // the person asked for the form
  const [pending, startTransition] = useTransition();
  const showForm = needWeight || needWaist || manual;
  // While the week's weight or waist is missing the form is the point of the section: no way to hide it.
  const canClose = !needWeight && !needWaist;

  /** Opens the form on a day, with the values already saved for it (to correct them). */
  function fillFrom(day: string) {
    const row = rows.find((r) => r.date === day);
    setDate(day);
    setWeight(row ? formatNumber(row.weightKg, 2) : "");
    setWaist(row?.waistCm != null ? formatNumber(row.waistCm, 1) : "");
    setMessage(null);
    setManual(true);
  }

  function save() {
    const weightKg = weight.trim() === "" ? undefined : parseDecimal(weight);
    const waistCm = waist.trim() === "" ? undefined : parseDecimal(waist);
    if (Number.isNaN(weightKg)) return setMessage({ text: "Informe o peso em kg.", error: true });
    if (Number.isNaN(waistCm)) return setMessage({ text: "Informe a cintura em cm.", error: true });
    setMessage(null);
    startTransition(async () => {
      const result = await saveMeasurementAction({
        date,
        ...(weightKg !== undefined ? { weightKg } : {}),
        ...(waistCm !== undefined ? { waistCm } : {}),
      });
      if ("error" in result) return setMessage({ text: result.error, error: true });
      setMessage({ text: "Medidas salvas.", error: false });
      setManual(false);
      router.refresh();
    });
  }

  return (
    <SectionCard
      data-testid="measurements-section"
      title="Medidas"
      summary="Peso e cintura, uma vez por semana, no domingo"
    >
      <Status label="Peso da semana" pending={needWeight} testId="status-weight" />
      <Status label="Cintura da semana" pending={needWaist} testId="status-waist" />

      {message && (
        <p
          role={message.error ? "alert" : "status"}
          className={message.error ? "text-destructive" : "text-primary"}
        >
          {message.text}
        </p>
      )}

      {showForm ? (
        <div className="space-y-3 rounded-xl border p-3">
          <div>
            <Label htmlFor="measure-date">Dia</Label>
            <Input
              id="measure-date"
              type="date"
              max={today}
              value={date}
              onChange={(e) => fillFrom(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="measure-weight">Peso (kg)</Label>
              <Input
                id="measure-weight"
                inputMode="decimal"
                placeholder="65,4"
                autoComplete="off"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="measure-waist">Cintura (cm)</Label>
              <Input
                id="measure-waist"
                inputMode="decimal"
                placeholder="90"
                autoComplete="off"
                value={waist}
                onChange={(e) => setWaist(e.target.value)}
              />
            </div>
          </div>
          <div className={cn("grid gap-3", canClose ? "grid-cols-[3fr_2fr]" : "grid-cols-1")}>
            <Button className="px-3" disabled={!hydrated || pending} onClick={save}>
              Salvar medidas
            </Button>
            {canClose && (
              <Button
                variant="secondary"
                disabled={pending}
                onClick={() => {
                  setManual(false);
                  setMessage(null);
                }}
              >
                Cancelar
              </Button>
            )}
          </div>
        </div>
      ) : (
        <Button
          size="full"
          variant="secondary"
          disabled={!hydrated}
          onClick={() => fillFrom(today)}
        >
          Corrigir ou registrar outro dia
        </Button>
      )}

      <MeasurementHistory
        rows={rows}
        selected={showForm ? date : ""}
        onPick={(row) => fillFrom(row.date)}
      />

      <p className="text-sm text-muted-foreground">
        Peso e cintura: uma vez por semana, no domingo de manhã. Peso: depois do banheiro e antes de
        comer. Cintura: na altura do umbigo, no fim de uma expiração normal, com a mesma fita. Se
        esquecer o domingo, registre o dia aqui. Altura não precisa ser medida de novo.
      </p>
      <Button asChild size="full" variant="secondary">
        <Link href="/perfil/dados">Mudar a altura (Editar dados)</Link>
      </Button>
    </SectionCard>
  );
}
