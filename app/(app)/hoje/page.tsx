import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MealsToday } from "@/components/today/meals-today";
import { WorkoutCard } from "@/components/today/workout-card";
import { computeTargets } from "@/lib/nutrition/targets";
import { ageOn, todayInSaoPaulo } from "@/lib/profile/age";
import { loadCommonFoods } from "@/server/foods";
import { getTodayMeals } from "@/server/meals";
import { getProfileInput } from "@/server/profile";
import { requireUser } from "@/server/session";
import { getTodayWorkout } from "@/server/workouts";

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
  const [workout, today, profile, commonFoods] = await Promise.all([
    getTodayWorkout(user.id),
    getTodayMeals(user.id),
    getProfileInput(user.id),
    loadCommonFoods(),
  ]);
  const targets = profile
    ? computeTargets({ ...profile, age: ageOn(profile.birthDate, todayInSaoPaulo()) })
    : null;
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold" data-testid="today-header">
        {headerDate()}
      </h1>
      {workout ? (
        <WorkoutCard workout={workout} />
      ) : (
        <p className="text-muted-foreground">Seu plano ainda não foi montado.</p>
      )}
      {!today && (
        <Card className="space-y-3" data-testid="no-menu">
          <p>Registre o que você come hoje para ver as refeições aqui.</p>
          <Button asChild size="full">
            <Link href="/plano/cardapio">Registrar minhas refeições</Link>
          </Button>
        </Card>
      )}
      {today && targets && (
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
