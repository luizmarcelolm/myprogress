import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/ui/section-card";
import { redoWorkoutAction, startWorkoutAction } from "@/server/workout-actions";
import type { TodayWorkout } from "@/server/today-workout";

/**
 * Today's workout (docs/escopo.md 3.3). Yellow while pending or in progress, green once done; a
 * finished workout offers "Refazer" instead of starting the next one.
 */
export function WorkoutCard({ workout }: { workout: TodayWorkout }) {
  const { status } = workout;
  const done = status === "done";
  const details = `${workout.exerciseCount} exercícios · ~${workout.minutes} min`;
  return (
    <SectionCard
      data-testid="workout-card"
      data-status={status}
      className={done ? "border-primary/60" : "border-warning/60"}
      title={<span data-testid="workout-title">{workout.dayName}</span>}
      summary={
        done
          ? `Próximo: ${workout.nextDayName ?? workout.dayName}`
          : status === "resume"
            ? "Você começou este treino e não terminou."
            : details
      }
      action={
        done ? (
          <span
            className="flex min-h-12 shrink-0 items-center rounded-xl bg-primary px-4 text-lg font-semibold text-primary-foreground"
            data-testid="finished-today"
          >
            ✓ Treino feito
          </span>
        ) : (
          <span
            className="flex min-h-12 shrink-0 items-center rounded-xl bg-warning px-4 text-lg font-semibold text-warning-foreground"
            data-testid="workout-pending"
          >
            {status === "resume" ? "Em andamento" : "Pendente"}
          </span>
        )
      }
    >
      <form action={done ? redoWorkoutAction : startWorkoutAction}>
        <Button type="submit" size="full" variant={done ? "secondary" : "default"}>
          {done ? "Refazer" : status === "resume" ? "Continuar treino" : "Iniciar treino"}
        </Button>
      </form>
    </SectionCard>
  );
}
