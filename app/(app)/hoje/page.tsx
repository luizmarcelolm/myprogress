import Link from "next/link";
import { LeaveGuard } from "@/components/system/leave-guard";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ReportCard } from "@/components/today/report-card";
import { WeighInCard } from "@/components/today/weigh-in-card";
import { MealsToday } from "@/components/today/meals-today";
import { WorkoutCard } from "@/components/today/workout-card";
import { loadCommonFoods } from "@/server/foods";
import { getTodayMeals } from "@/server/meals";
import { isTrainingDay } from "@/lib/training/weekdays";
import { todayInSaoPaulo } from "@/lib/profile/age";
import { getTrainingWeekdays } from "@/server/profile";
import { getTargets } from "@/server/targets";
import { requireUser } from "@/server/session";
import { getTodayWorkout } from "@/server/today-workout";
import { getWeighInState } from "@/server/weigh-in";
import { ensureWeeklyReport } from "@/server/weekly-report";

export const metadata = { title: "Hoje" };

/** "Segunda-feira, 02/03", in São Paulo time. */
function headerDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const weekday = get("weekday");
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${get("day")}/${get("month")}`;
}

export default async function TodayPage() {
  const user = await requireUser();
  // Everything the screen needs is fetched together.
  const [weekdays, workout, today, targets, commonFoods, weighIn, report] = await Promise.all([
    getTrainingWeekdays(user.id),
    getTodayWorkout(user.id),
    getTodayMeals(user.id),
    getTargets(user.id),
    loadCommonFoods(),
    getWeighInState(user.id),
    ensureWeeklyReport(user.id),
  ]);
  // Rest days (the weekdays not marked in the profile) show neither the workout nor the meals.
  const restDay = weekdays !== null && !isTrainingDay(weekdays, todayInSaoPaulo());
  return (
    <div className="space-y-2">
      <LeaveGuard
        title="Fechar o My Progress?"
        message="Você vai sair do app. O que já foi salvo continua aqui."
        leaveLabel="Fechar o app"
      />
      <h1 className="text-2xl font-bold" data-testid="today-header">
        {headerDate()}
      </h1>
      {report && <ReportCard report={report} />}
      <WeighInCard
        needWeight={weighIn.needWeight}
        needWaist={weighIn.needWaist}
        late={weighIn.late}
      />
      {restDay ? (
        <p className="text-muted-foreground" data-testid="rest-day">
          Hoje é dia de descanso.
        </p>
      ) : workout ? (
        <WorkoutCard workout={workout} />
      ) : (
        <p className="text-muted-foreground">Seu plano ainda não foi montado.</p>
      )}
      {!restDay && !today && (
        <Card className="space-y-3" data-testid="no-menu">
          <p>Registre o que você come hoje para ver as refeições aqui.</p>
          <Button asChild size="full">
            <Link href="/plano/cardapio">Registrar minhas refeições</Link>
          </Button>
        </Card>
      )}
      {!restDay && today && targets && (
        <MealsToday
          meals={today.meals}
          foods={today.foods}
          commonFoods={commonFoods}
          targets={{ kcal: targets.kcal, proteinG: targets.proteinG }}
        />
      )}
    </div>
  );
}
