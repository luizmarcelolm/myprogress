import { WorkoutCard } from "@/components/today/workout-card";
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
  const workout = await getTodayWorkout(user.id);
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
    </div>
  );
}
