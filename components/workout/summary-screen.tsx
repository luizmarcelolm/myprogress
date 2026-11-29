import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ChoiceButton } from "@/components/ui/choice-button";
import { formatNumber } from "@/lib/format";
import {
  CARDIO_KINDS,
  CARDIO_LABELS,
  CARDIO_MINUTES,
  CARDIO_WEEKLY_GOAL,
  type CardioKind,
} from "@/lib/training/cardio";

export type LoadIncrease = { namePt: string; fromKg: number; toKg: number };

type Props = {
  minutes: number;
  setsDone: number;
  increases: LoadIncrease[];
  cardioThisWeek: number;
  cardio: CardioKind | null;
  onCardio: (kind: CardioKind | null) => void;
  /** True once "Concluir" was pressed and the workout is still on its way to the server. */
  waitingForConnection: boolean;
  disabled: boolean;
  onConclude: () => void;
};

/** End of the workout: time, sets and which loads went up (docs/escopo.md 3.4). */
export function SummaryScreen({
  minutes,
  setsDone,
  increases,
  cardioThisWeek,
  cardio,
  onCardio,
  waitingForConnection,
  disabled,
  onConclude,
}: Props) {
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Treino feito!</h1>
      <Card className="space-y-1" data-testid="workout-summary">
        <p className="text-xl">
          Tempo: <strong data-testid="summary-minutes">{minutes} min</strong>
        </p>
        <p className="text-xl">
          Séries feitas: <strong data-testid="summary-sets">{setsDone}</strong>
        </p>
      </Card>
      <Card>
        <p className="mb-2 text-xl font-semibold">Cargas que subiram</p>
        {increases.length === 0 ? (
          <p className="text-muted-foreground">Nenhuma desta vez. Siga tentando mais repetições.</p>
        ) : (
          <ul className="space-y-1" data-testid="load-increases">
            {increases.map((i) => (
              <li key={i.namePt}>
                {i.namePt}: {formatNumber(i.fromKg, 2)} → {formatNumber(i.toKg, 2)} kg
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card className="space-y-3" data-testid="cardio-card">
        <div>
          <p className="text-xl font-semibold">Cardio opcional</p>
          <p className="text-muted-foreground">
            {CARDIO_MINUTES} min depois do treino. Nesta semana: {cardioThisWeek} (meta:{" "}
            {CARDIO_WEEKLY_GOAL}).
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {CARDIO_KINDS.map((kind) => (
            <ChoiceButton
              key={kind}
              selected={cardio === kind}
              className="text-center"
              disabled={disabled}
              onClick={() => onCardio(cardio === kind ? null : kind)}
            >
              {CARDIO_LABELS[kind]}
            </ChoiceButton>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">Toque na opção que você fez. Sem corrida.</p>
      </Card>
      {waitingForConnection && (
        <p role="status" className="text-muted-foreground">
          Sem internet no momento. O treino está salvo no celular e será enviado quando a conexão
          voltar. Pode fechar o app.
        </p>
      )}
      <Button size="full" className="min-h-16 text-xl" disabled={disabled} onClick={onConclude}>
        Concluir
      </Button>
    </div>
  );
}
