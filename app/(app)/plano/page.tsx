import Link from "next/link";
import { MenuView } from "@/components/diet/menu-view";
import { PlanDays } from "@/components/plan/plan-days";
import { TargetSummary } from "@/components/profile/target-summary";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { computeTargets } from "@/lib/nutrition/targets";
import { ageOn, todayInSaoPaulo } from "@/lib/profile/age";
import { PROPOSED_SPLITS } from "@/lib/training/templates";
import type { Split } from "@/lib/training/types";
import { loadFoods } from "@/server/foods";
import { getCurrentMenu } from "@/server/menus";
import { getActivePlan } from "@/server/plans";
import { getProfileInput } from "@/server/profile";
import { requireUser } from "@/server/session";
import { MEALS } from "@/lib/nutrition/foods";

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
  const [profile, plan, current] = await Promise.all([
    getProfileInput(user.id),
    getActivePlan(user.id),
    getCurrentMenu(user.id),
  ]);
  const foods = current
    ? await loadFoods(MEALS.flatMap((m) => current.menu[m].map((i) => i.foodId)))
    : [];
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
      {!current && (
        <Card className="space-y-3" data-testid="no-menu">
          <p>
            Você ainda não registrou sua dieta. Registre o que você come hoje e o app sugere os
            ajustes.
          </p>
          <Button asChild size="full">
            <Link href="/plano/cardapio">Registrar minhas refeições</Link>
          </Button>
        </Card>
      )}
      {current && targets && (
        <>
          <h2 className="text-2xl font-bold">Cardápio</h2>
          <MenuView
            menu={current.menu}
            foods={new Map(foods.map((f) => [f.id, f]))}
            targets={{ kcal: targets.kcal, proteinG: targets.proteinG }}
          />
          <Button asChild variant="secondary" size="full">
            <Link href="/plano/cardapio">Refazer meu cardápio</Link>
          </Button>
        </>
      )}
    </div>
  );
}
