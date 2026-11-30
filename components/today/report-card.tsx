"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { CollapsibleCard } from "@/components/ui/collapsible-card";
import { GOAL_LABELS, type Goal } from "@/lib/nutrition/constants";
import { useHydrated } from "@/lib/use-hydrated";
import { decideReportAction } from "@/server/progress-actions";

type Status = "none" | "pending" | "applied" | "dismissed";
export type ReportCardData = {
  id: string;
  lines: string[];
  adjustmentKcal: number;
  adjustmentStatus: Status;
  goalSuggestion: Goal | null;
  goalSuggestionStatus: Status;
};

/** Monday's report (docs/escopo.md 3.3 and 6.6). The app recommends, the person decides. */
export function ReportCard({ report }: { report: ReportCardData }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function decide(decision: string, then?: string) {
    setError(null);
    startTransition(async () => {
      const result = await decideReportAction(report.id, decision);
      if ("error" in result) return setError(result.error);
      if (then) router.push(then);
      else router.refresh();
    });
  }

  const adjustmentPending = report.adjustmentStatus === "pending";
  const goalPending = report.goalSuggestionStatus === "pending" && report.goalSuggestion;
  return (
    <CollapsibleCard
      data-testid="report-card"
      title="Relatório da semana"
      summary={
        adjustmentPending || goalPending ? "Há uma decisão para você" : "Veja como foi a semana"
      }
    >
      <ul className="space-y-1">
        {report.lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      {adjustmentPending && (
        <div className="grid grid-cols-2 gap-3">
          <Button disabled={!hydrated || pending} onClick={() => decide("applyAdjustment")}>
            Aplicar ajuste
          </Button>
          <Button
            variant="secondary"
            disabled={!hydrated || pending}
            onClick={() => decide("dismissAdjustment")}
          >
            Agora não
          </Button>
        </div>
      )}
      {report.adjustmentStatus === "applied" && (
        <p className="text-primary" data-testid="adjustment-applied">
          ✓ Ajuste aplicado: metas e cardápio atualizados.
        </p>
      )}
      {goalPending && report.goalSuggestion && (
        <div className="space-y-2 rounded-xl border p-3" data-testid="goal-suggestion">
          <p>
            Pela sua cintura, o app sugere trocar para{" "}
            <strong>{GOAL_LABELS[report.goalSuggestion]}</strong>.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Button
              disabled={!hydrated || pending}
              onClick={() => decide("applyGoalChange", "/plano/ajuste")}
            >
              Concordo
            </Button>
            <Button
              variant="secondary"
              disabled={!hydrated || pending}
              onClick={() => decide("dismissGoalChange")}
            >
              Agora não
            </Button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
    </CollapsibleCard>
  );
}
