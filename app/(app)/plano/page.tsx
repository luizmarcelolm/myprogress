import { PlanDays } from "@/components/plan/plan-days";
import { TargetSummary } from "@/components/profile/target-summary";
import { Card } from "@/components/ui/card";
import { computeTargets } from "@/lib/nutrition/targets";
import { ageOn, todayInSaoPaulo } from "@/lib/profile/age";
import { PROPOSED_SPLITS } from "@/lib/training/templates";
import type { Split } from "@/lib/training/types";
import { getActivePlan } from "@/server/plans";
import { getProfileInput } from "@/server/profile";
import { requireUser } from "@/server/session";

export const metadata = { title: "Plano" };

/** Minutes per workout versus the 60 minutes the plan is built for (docs/escopo.md 4.1). */
function minutesNote(minutes: number): string | null {
  if (minutes < 60) {
    return `Você tem ${minutes} min por treino e o plano é pensado para 60 min: pode ficar corrido.`;
  }
  if (minutes > 60) {
    return `Com ${minutes} min por treino, o tempo que passar de 60 min vira caminhada ou mobilidade. Mais exercícios não aumentam o resultado.`;
  }
  return null;
}

export default async function PlanPage() {
  const user = await requireUser();
  const [profile, plan] = await Promise.all([getProfileInput(user.id), getActivePlan(user.id)]);
  const targets = profile
    ? computeTargets({ ...profile, age: ageOn(profile.birthDate, todayInSaoPaulo()) })
    : null;
  const note = profile ? minutesNote(profile.minutesPerSession) : null;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Plano</h1>
      {profile && targets && (
        <TargetSummary goal={profile.goal} kcal={targets.kcal} proteinG={targets.proteinG} />
      )}
      {note && <p className="text-muted-foreground">{note}</p>}
      {plan ? (
        <>
          {PROPOSED_SPLITS.includes(plan.split as Split) && (
            <Card>
              <p>
                Este plano de {plan.days.length} dias é uma proposta montada a partir do modelo de 5
                dias. Peça para revisar com quem acompanha seu treino.
              </p>
            </Card>
          )}
          <PlanDays days={plan.days} />
        </>
      ) : (
        <p className="text-muted-foreground">Seu plano ainda não foi montado.</p>
      )}
    </div>
  );
}
