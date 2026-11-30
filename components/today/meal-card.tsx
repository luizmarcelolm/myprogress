"use client";

import { useState, useTransition } from "react";
import { MealEditor } from "@/components/diet/meal-editor";
import { Button } from "@/components/ui/button";
import { CollapsibleCard } from "@/components/ui/collapsible-card";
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
import { changeMealAction, markMealAction } from "@/server/diet-actions";
import type { MealStatus } from "@/server/meals";

type Props = {
  meal: MealKey;
  items: MenuItem[];
  status: MealStatus;
  foods: FoodIndex;
  commonFoods: Food[];
  /** Tells the page what was eaten, so the day total updates at once. */
  onChange: (status: MealStatus, items: MenuItem[]) => void;
  /** Foods found through the search, which the page needs to total the day. */
  onFoodsKnown: (foods: Food[]) => void;
};

/** One meal of the day: "✓ Comi" with one tap, "Alterei" to change foods or portions. */
export function MealCard({
  meal,
  items,
  status,
  foods,
  commonFoods,
  onChange,
  onFoodsKnown,
}: Props) {
  const hydrated = useHydrated();
  const [editing, setEditing] = useState<MenuItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const totals = sumTotals(items, foods);

  function fail(message: string, previous: { status: MealStatus; items: MenuItem[] }) {
    setError(message);
    onChange(previous.status, previous.items);
  }

  function ate() {
    const previous = { status, items };
    onChange("done", items); // optimistic: the screen changes now, the save happens in the background
    setError(null);
    startTransition(async () => {
      const result = await markMealAction(meal, "done");
      if ("error" in result) fail("Não deu para salvar. Tente de novo.", previous);
    });
  }

  function undo() {
    const previous = { status, items };
    onChange("pending", items);
    setError(null);
    startTransition(async () => {
      const result = await markMealAction(meal, "clear");
      if ("error" in result) fail("Não deu para salvar. Tente de novo.", previous);
    });
  }

  function saveChange() {
    if (!editing) return;
    const previous = { status, items };
    const next = editing;
    onChange("changed", next);
    setEditing(null);
    setError(null);
    startTransition(async () => {
      const result = await changeMealAction(meal, next);
      if ("error" in result) fail("Não deu para salvar. Tente de novo.", previous);
    });
  }

  const kcal = `${formatNumber(totals.kcal, 0)} kcal · ${formatNumber(totals.protein, 0)} g de proteína`;
  return (
    <CollapsibleCard
      data-testid={`today-${meal}`}
      data-status={status}
      title={MEAL_LABELS[meal]}
      summary={kcal}
      open={editing ? true : undefined}
      action={
        status === "pending" ? (
          <Button className="min-h-12 px-4" disabled={!hydrated} onClick={ate}>
            ✓ Comi
          </Button>
        ) : (
          <span className="shrink-0 font-semibold text-primary" data-testid="meal-status">
            {status === "done" ? "✓ Comi" : "✓ Alterado"}
          </span>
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
          <div className="grid grid-cols-2 gap-3">
            {status === "pending" ? (
              <span />
            ) : (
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
    </CollapsibleCard>
  );
}
