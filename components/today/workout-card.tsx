import { Button } from "@/components/ui/button";
import { CollapsibleCard } from "@/components/ui/collapsible-card";
import type { TodayWorkout } from "@/server/workouts";
import { startWorkoutAction } from "@/server/workout-actions";

/** Today's workout in one line, with "Iniciar treino" always one tap away (docs/escopo.md 3.3). */
export function WorkoutCard({ workout }: { workout: TodayWorkout }) {
  const summary = workout.finishedToday ? (
    <span className="text-primary" data-testid="finished-today">
      Treino de hoje concluído ✓
    </span>
  ) : workout.resume ? (
    "Você começou este treino e não terminou."
  ) : (
    `${workout.exerciseCount} exercícios · ~${workout.minutes} min`
  );
  return (
    <CollapsibleCard
      data-testid="workout-card"
      title={
        <>
          {workout.finishedToday && <span className="font-normal">Próximo: </span>}
          <span data-testid="workout-title">{workout.dayName}</span>
        </>
      }
      summary={summary}
      action={
        <form action={startWorkoutAction}>
          <Button type="submit" className="min-h-12">
            {workout.resume ? "Continuar treino" : "Iniciar treino"}
          </Button>
        </form>
      }
    >
      <p>
        {workout.exerciseCount} exercícios · ~{workout.minutes} min
      </p>
    </CollapsibleCard>
  );
}
