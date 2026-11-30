"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { LogSetInput } from "@/lib/schemas/workout";
import type { CardioKind } from "@/lib/training/cardio";
import { loadStepKg } from "@/lib/training/progression";
import { suggestSet } from "@/lib/training/set-suggestion";
import {
  currentSlotIndex,
  exerciseForSlot,
  mergeLogged,
  orderSlots,
  pendingCount,
  slotProgress,
} from "@/lib/training/workout-state";
import type { LoggedSet, WorkoutScreenData } from "@/lib/training/workout-types";
import { useHydrated } from "@/lib/use-hydrated";
import { InfoPanel, SwapPanel } from "./exercise-panels";
import { PlatePrompt } from "./plate-prompt";
import { RestScreen } from "./rest-screen";
import { SetScreen, type SetResult } from "./set-screen";
import { SummaryScreen, type LoadIncrease } from "./summary-screen";
import { useSkippedSlots } from "./use-skipped-slots";
import { useWakeLock } from "./use-wake-lock";
import { useWorkoutSync } from "./use-workout-sync";

type Rest = { seconds: number; next: { slug: string; namePt: string } | null; key: number };

/** Clock reads live outside the component: they only happen in event handlers. */
const nowMs = () => Date.now();

const toLogged = (set: LogSetInput): LoggedSet => ({
  id: set.id,
  planExerciseId: set.planExerciseId,
  exerciseId: set.exerciseId,
  setNumber: set.setNumber,
  weightKg: set.weightKg,
  reps: set.reps,
  effort: set.effort,
});

/** Guided workout (docs/escopo.md 3.4): one set at a time, rest timer, next exercise, summary. */
export function WorkoutMode({ data }: { data: WorkoutScreenData }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const { queue, enqueue } = useWorkoutSync(data.sessionId);
  const { skipped, skip, clear: clearSkipped } = useSkippedSlots(data.sessionId);
  useWakeLock(true);

  const [local, setLocal] = useState<LoggedSet[]>([]);
  const [choice, setChoice] = useState<Record<string, string>>({});
  const [rest, setRest] = useState<Rest | null>(null);
  const [panel, setPanel] = useState<"info" | "swap" | null>(null);
  const [plateKg, setPlateKg] = useState(data.plateWeightKg);
  const [startedMs] = useState(() => Date.now());
  const [endedMs, setEndedMs] = useState<number | null>(null);
  const [concluded, setConcluded] = useState(false);
  const [cardio, setCardio] = useState<CardioKind | null>(null);

  const queuedSets = queue.flatMap((op) => (op.kind === "set" ? [toLogged(op.payload)] : []));
  const logged = mergeLogged(data.logged, queuedSets, local);
  // Skipped exercises ("Pular") wait at the end of the list.
  const slots = orderSlots(data.slots, skipped);
  const index = currentSlotIndex(slots, logged);
  const total = slots.length;
  const remaining = pendingCount(slots, logged);
  const completed = total - remaining;

  useEffect(() => {
    if (concluded && queue.length === 0) {
      router.replace("/hoje");
      router.refresh();
    }
  }, [concluded, queue.length, router]);

  const slot = index === -1 ? null : slots[index];
  const exerciseId = slot ? exerciseForSlot(slot, logged, choice[slot.planExerciseId]) : null;
  const exercise = exerciseId ? data.exercises[exerciseId] : undefined;

  function onSetDone(result: SetResult) {
    if (!slot || !exercise) return;
    const done = slotProgress(slot, logged).done;
    const set: LogSetInput = {
      id: crypto.randomUUID(),
      sessionId: data.sessionId,
      planExerciseId: slot.planExerciseId,
      exerciseId: exercise.id,
      setNumber: done + 1,
      ...result,
    };
    enqueue({ kind: "set", payload: set });
    setLocal((list) => [...list, toLogged(set)]);
    setPanel(null);

    const slotFinished = done + 1 >= slot.sets;
    const nextSlot = slots.slice(index + 1).find((s) => !slotProgress(s, logged).complete);
    if (slotFinished && !nextSlot) return setEndedMs(nowMs()); // last set of the workout: no rest
    const upcoming =
      slotFinished && nextSlot ? data.exercises[nextSlot.optionIds[0] as string] : undefined;
    setRest({
      seconds: exercise.restSeconds,
      next: upcoming ? { slug: upcoming.slug, namePt: upcoming.namePt } : null,
      key: nowMs(),
    });
  }

  function skipCurrent() {
    if (!slot) return;
    skip(slot.planExerciseId);
    setPanel(null);
  }

  function conclude() {
    const finishedAt = new Date(endedMs ?? startedMs).toISOString();
    enqueue({
      kind: "finish",
      payload: { sessionId: data.sessionId, finishedAt, ...(cardio ? { cardio } : {}) },
    });
    clearSkipped();
    setConcluded(true);
  }

  const bar = (
    <div className="fixed inset-x-0 bottom-0 border-t bg-card p-3">
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={completed}
        className="h-3 overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full bg-primary" style={{ width: `${(completed / total) * 100}%` }} />
      </div>
      <p className="mt-1 text-center text-sm text-muted-foreground" data-testid="progress-text">
        {completed} de {total} exercícios
      </p>
    </div>
  );

  let content: React.ReactNode;
  if (index === -1) {
    const increases: LoadIncrease[] = data.slots.flatMap((s) => {
      const info = data.exercises[exerciseForSlot(s, logged, undefined)];
      const today = logged
        .filter((l) => l.planExerciseId === s.planExerciseId)
        .map((l) => l.weightKg);
      const before = info?.history?.map((h) => h.weightKg) ?? [];
      if (!info || today.length === 0 || before.length === 0) return [];
      const [to, from] = [Math.max(...today), Math.max(...before)];
      return to > from ? [{ namePt: info.namePt, fromKg: from, toKg: to }] : [];
    });
    content = (
      <SummaryScreen
        minutes={Math.max(
          1,
          Math.round(((endedMs ?? startedMs) - Date.parse(data.startedAt)) / 60000),
        )}
        setsDone={logged.length}
        increases={increases}
        cardioThisWeek={data.cardioThisWeek + (cardio ? 1 : 0)}
        cardio={cardio}
        onCardio={setCardio}
        waitingForConnection={concluded && queue.length > 0}
        disabled={!hydrated || concluded}
        onConclude={conclude}
      />
    );
  } else if (rest) {
    content = (
      <RestScreen
        key={rest.key}
        seconds={rest.seconds}
        next={rest.next}
        onDone={() => setRest(null)}
      />
    );
  } else if (slot && exercise) {
    const step = loadStepKg(exercise.equipment, plateKg);
    const doneToday = logged
      .filter((l) => l.planExerciseId === slot.planExerciseId && l.exerciseId === exercise.id)
      .map(({ setNumber, weightKg, reps, effort }) => ({ setNumber, weightKg, reps, effort }));
    const setNumber = slotProgress(slot, logged).done + 1;
    if (panel === "info") {
      content = <InfoPanel exercise={exercise} onClose={() => setPanel(null)} />;
    } else if (panel === "swap") {
      content = (
        <SwapPanel
          options={slot.optionIds.flatMap((id) => data.exercises[id] ?? [])}
          currentId={exercise.id}
          onClose={() => setPanel(null)}
          onPick={(id) => {
            setChoice((c) => ({ ...c, [slot.planExerciseId]: id }));
            setPanel(null);
          }}
        />
      );
    } else if (step === null) {
      content = <PlatePrompt onSaved={setPlateKg} />;
    } else {
      content = (
        <SetScreen
          key={`${slot.planExerciseId}-${exercise.id}-${setNumber}`}
          exercise={exercise}
          setNumber={setNumber}
          totalSets={slot.sets}
          repMin={slot.repMin}
          repMax={slot.repMax}
          suggestion={suggestSet({
            history: exercise.history,
            doneToday,
            plannedSets: slot.sets,
            repMin: slot.repMin,
            repMax: slot.repMax,
            step,
          })}
          step={step}
          canSwap={slot.optionIds.length > 1}
          onSkip={remaining > 1 ? skipCurrent : undefined}
          onDone={onSetDone}
          onInfo={() => setPanel("info")}
          onSwap={() => setPanel("swap")}
        />
      );
    }
  }

  return (
    <main className="mx-auto max-w-md space-y-2 p-4 pb-20">
      <header className="flex items-center justify-between">
        <p className="text-muted-foreground" data-testid="day-name">
          {data.dayName}
        </p>
        <Link href="/hoje" className="min-h-12 content-center text-muted-foreground underline">
          Sair do treino
        </Link>
      </header>
      <fieldset disabled={!hydrated} className="contents">
        {content}
      </fieldset>
      {bar}
    </main>
  );
}
