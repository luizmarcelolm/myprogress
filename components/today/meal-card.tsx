"use client";

import { useState, useTransition } from "react";
import { MealEditor } from "@/components/diet/meal-editor";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/ui/section-card";
import { formatNumber } from "@/lib/format";
import {
  MEAL_LABELS,
  describeItem,
  sumTotals,
  type Food,
  type FoodIndex,
  type MealKey,
  type MenuItem,
} from "@/lib/nutrition/foods";
import { useHydrated } from "@/lib/use-hydrated";
import { cn } from "@/lib/utils";
import { changeMealAction, markMealAction } from "@/server/diet-actions";
import type { MealStatus } from "@/server/meals";

export type MealState = { status: MealStatus; items: MenuItem[]; altered: boolean };

type Props = {
  meal: MealKey;
  state: MealState;
  foods: FoodIndex;
  commonFoods: Food[];
  /** Tells the page what changed, so the day total updates at once. */
  onChange: (next: MealState) => void;
  /** Foods found through the search, which the page needs to total the day. */
  onFoodsKnown: (foods: Food[]) => void;
};

/**
 * One meal of the day. Yellow "Pendente" until the person taps it, then green "✓ Comi".
 * "Alterei" changes the foods and only adds a small "alterado" tag: it does not mark the meal as eaten.
 */
export function MealCard({ meal, state, foods, commonFoods, onChange, onFoodsKnown }: Props) {
  const hydrated = useHydrated();
  const [editing, setEditing] = useState<MenuItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const { status, items, altered } = state;
  const totals = sumTotals(items, foods);

  /** Applies the change on screen now and saves in the background; goes back if the save fails. */
  function save(next: MealState, run: () => Promise<{ ok: true } | { error: string }>) {
    onChange(next);
    setError(null);
    startTransition(async () => {
      const result = await run();
      if ("error" in result) {
        setError("Não deu para salvar. Tente de novo.");
        onChange(state);
      }
    });
  }

  const ate = () => save({ ...state, status: "done" }, () => markMealAction(meal, "done"));
  const undo = () => save({ ...state, status: "pending" }, () => markMealAction(meal, "clear"));

  function saveChange() {
    if (!editing) return;
    const next = editing;
    setEditing(null);
    save({ status, items: next, altered: true }, () => changeMealAction(meal, next));
  }

  const done = status === "done";
  return (
    <SectionCard
      data-testid={`today-${meal}`}
      data-status={status}
      className={done ? "border-primary/60" : "border-warning/60"}
      title={MEAL_LABELS[meal]}
      summary={
        <>
          {formatNumber(totals.kcal, 0)} kcal · {formatNumber(totals.protein, 0)} g de proteína
          {altered && (
            <span
              className="ml-2 rounded-full bg-muted px-2 py-0.5 text-sm font-semibold text-foreground"
              data-testid="meal-altered"
            >
              alterado
            </span>
          )}
        </>
      }
      action={
        done ? (
          <span
            className="flex min-h-12 shrink-0 items-center rounded-xl bg-primary px-4 text-lg font-semibold text-primary-foreground"
            data-testid="meal-status"
          >
            ✓ Comi
          </span>
        ) : (
          <Button
            className="bg-warning px-4 text-warning-foreground hover:bg-warning/90"
            aria-label="Pendente. Toque quando comer."
            disabled={!hydrated || editing !== null}
            onClick={ate}
          >
            Pendente
          </Button>
        )
      }
    >
      {editing ? (
        <div className="space-y-3">
          <MealEditor
            items={editing}
            foods={foods}
            commonFoods={commonFoods}
            onChange={setEditing}
            onFoodsKnown={onFoodsKnown}
          />
          <div className="grid grid-cols-2 gap-3">
            <Button onClick={saveChange}>Salvar</Button>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Cancelar
            </Button>
          </div>
        </div>
      ) : (
        <>
          {items.length === 0 ? (
            <p className="text-muted-foreground">Sem alimentos nesta refeição.</p>
          ) : (
            <ul className="list-disc space-y-1 pl-5" data-testid="meal-items">
              {items.map((item, i) => (
                <li key={`${item.foodId}-${i}`}>{describeItem(item, foods)}</li>
              ))}
            </ul>
          )}
          <div className={cn("grid gap-3", done ? "grid-cols-2" : "grid-cols-1")}>
            {done && (
              <Button variant="secondary" disabled={!hydrated} onClick={undo}>
                Desfazer
              </Button>
            )}
            <Button variant="secondary" disabled={!hydrated} onClick={() => setEditing(items)}>
              Alterei
            </Button>
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
    </SectionCard>
  );
}
