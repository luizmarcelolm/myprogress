import Image from "next/image";
import { ExercisePhoto } from "@/components/plan/exercise-photo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EQUIPMENT_LABELS } from "@/lib/training/equipment";
import { exerciseImage, IMAGE_HEIGHT, IMAGE_WIDTH } from "@/lib/training/images";
import type { CatalogExercise } from "@/lib/training/types";

type Props = {
  equipment: string;
  exercise: CatalogExercise;
  /** Photo of the exercise of the next question, fetched while this one is on screen. */
  preloadSlug: string | null;
  notice: string[];
  disabled: boolean;
  onAnswer: (available: boolean) => void;
};

/** "Do you have this machine?" with the photo of an exercise that uses it. */
export function EquipmentQuestion({
  equipment,
  exercise,
  preloadSlug,
  notice,
  disabled,
  onAnswer,
}: Props) {
  const label = EQUIPMENT_LABELS[equipment] ?? equipment;
  return (
    <div className="space-y-4">
      {notice.length > 0 && (
        <Card data-testid="substitution-notice" className="border-primary">
          {notice.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </Card>
      )}
      <ExercisePhoto slug={exercise.slug} alt={exercise.namePt} priority />
      <p className="text-muted-foreground">{exercise.namePt}</p>
      <p className="text-2xl font-bold" data-testid="equipment-question">
        Tem {label}?
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Button disabled={disabled} onClick={() => onAnswer(true)}>
          Sim
        </Button>
        <Button variant="secondary" disabled={disabled} onClick={() => onAnswer(false)}>
          Não
        </Button>
      </div>
      {preloadSlug && (
        <div hidden aria-hidden>
          <Image
            src={exerciseImage(preloadSlug, 0)}
            alt=""
            width={IMAGE_WIDTH}
            height={IMAGE_HEIGHT}
            sizes="(max-width: 640px) 100vw, 480px"
            loading="eager"
          />
        </div>
      )}
    </div>
  );
}
