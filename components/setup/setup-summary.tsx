import { PlanDays, type PlanDayItems } from "@/components/plan/plan-days";
import { TargetSummary } from "@/components/profile/target-summary";
import { Button } from "@/components/ui/button";
import type { Goal } from "@/lib/nutrition/constants";

type Props = {
  goal: Goal;
  kcal: number;
  proteinG: number;
  days: PlanDayItems[];
  proposal: boolean;
  disabled: boolean;
  error: string | null;
  onStart: () => void;
  onBack: () => void;
};

/** Last screen of the setup: the daily targets and the training week that was built. */
export function SetupSummary({
  goal,
  kcal,
  proteinG,
  days,
  proposal,
  disabled,
  error,
  onStart,
  onBack,
}: Props) {
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold">Seu plano</h1>
      <TargetSummary goal={goal} kcal={kcal} proteinG={proteinG} />
      {proposal && (
        <p className="text-muted-foreground" data-testid="proposal-note">
          Este plano de {days.length} dias é uma proposta montada a partir do modelo de 5 dias. Peça
          para revisar com quem acompanha seu treino.
        </p>
      )}
      <PlanDays days={days} />
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <Button size="full" disabled={disabled} onClick={onStart}>
        Começar
      </Button>
      <Button size="full" variant="ghost" disabled={disabled} onClick={onBack}>
        Voltar
      </Button>
    </div>
  );
}
