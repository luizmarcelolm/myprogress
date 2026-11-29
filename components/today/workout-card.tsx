import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { TodayWorkout } from "@/server/workouts";
import { startWorkoutAction } from "@/server/workout-actions";

/** Today's workout and the big "Iniciar treino" button (docs/escopo.md 3.3). */
export function WorkoutCard({ workout }: { workout: TodayWorkout }) {
  return (
    <Card data-testid="workout-card" className="space-y-3">
      {workout.finishedToday && (
        <p className="text-primary" data-testid="finished-today">
          Treino de hoje concluído ✓
        </p>
      )}
      <div>
        {workout.finishedToday && <p className="text-muted-foreground">Próximo treino</p>}
        <p className="text-2xl font-bold" data-testid="workout-title">
          {workout.dayName}
        </p>
        <p className="text-muted-foreground">
          {workout.exerciseCount} exercícios · ~{workout.minutes} min
        </p>
        {workout.resume && (
          <p className="text-muted-foreground">Você começou este treino e não terminou.</p>
        )}
      </div>
      <form action={startWorkoutAction}>
        <Button size="full" className="min-h-16 text-xl" type="submit">
          {workout.resume ? "Continuar treino" : "Iniciar treino"}
        </Button>
      </form>
    </Card>
  );
}
