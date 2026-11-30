import { ExercisePhoto } from "@/components/plan/exercise-photo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EQUIPMENT_LABELS } from "@/lib/training/equipment";
import type { Substitution } from "@/lib/training/substitutions";

type Props = {
  equipment: string;
  substitutions: Substitution[];
  disabled: boolean;
  onContinue: () => void;
  onBack: () => void;
};

/**
 * Shown after a "Não" to a machine: the exercise that takes its place, with its photo, before the
 * next machine is asked about (docs/escopo.md 3.2, step 5).
 */
export function SubstitutionReview({
  equipment,
  substitutions,
  disabled,
  onContinue,
  onBack,
}: Props) {
  const label = EQUIPMENT_LABELS[equipment] ?? equipment;
  return (
    <div className="space-y-4" data-testid="substitution-review">
      <p className="text-2xl font-bold">Sem {label}</p>
      <Card data-testid="substitution-notice" className="space-y-5 border-primary">
        <p className="inline-block rounded-full bg-primary px-3 py-1 text-sm font-bold text-primary-foreground">
          Substituição
        </p>
        {substitutions.map(({ original, substitute, sets, repMin, repMax }) => (
          <div key={`${original.slug}>${substitute.slug}`} className="space-y-2">
            <ExercisePhoto slug={substitute.slug} alt={substitute.namePt} priority />
            <p className="text-xl font-bold">{substitute.namePt}</p>
            <p>
              Sem {label}: entra {substitute.namePt} no lugar de {original.namePt} ({sets} ×{" "}
              {repMin}–{repMax}).
            </p>
          </div>
        ))}
        <p className="text-muted-foreground">
          Esta é uma substituição: o músculo e as séries continuam os mesmos, só muda o exercício.
        </p>
      </Card>
      <Button size="full" disabled={disabled} onClick={onContinue}>
        Continuar
      </Button>
      <Button size="full" variant="ghost" disabled={disabled} onClick={onBack}>
        Voltar
      </Button>
    </div>
  );
}
