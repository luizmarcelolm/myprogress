"use client";

import { useState } from "react";
import { MealCard } from "@/components/today/meal-card";
import { Card } from "@/components/ui/card";
import { formatNumber } from "@/lib/format";
import {
  MEALS,
  sumTotals,
  type Food,
  type FoodIndex,
  type MealKey,
  type MenuItem,
} from "@/lib/nutrition/foods";
import type { MealStatus, TodayMeal } from "@/server/meals";

type State = Record<MealKey, { status: MealStatus; items: MenuItem[] }>;

/** The day's meals, with what was eaten so far against the targets. */
export function MealsToday({
  meals,
  foods,
  commonFoods,
  targets,
}: {
  meals: TodayMeal[];
  foods: Food[];
  commonFoods: Food[];
  targets: { kcal: number; proteinG: number };
}) {
  const [index, setIndex] = useState<FoodIndex>(() => new Map(foods.map((f) => [f.id, f])));
  const [state, setState] = useState<State>(
    () =>
      Object.fromEntries(meals.map((m) => [m.meal, { status: m.status, items: m.items }])) as State,
  );
  const planned = Object.fromEntries(meals.map((m) => [m.meal, m.planned])) as Record<
    MealKey,
    MenuItem[]
  >;

  const eaten = MEALS.flatMap((meal) =>
    state[meal].status === "pending" ? [] : state[meal].items,
  );
  const totals = sumTotals(eaten, index);

  return (
    <section aria-label="Refeições de hoje" className="space-y-3">
      <h2 className="text-2xl font-bold">Refeições</h2>
      {MEALS.map((meal) => (
        <MealCard
          key={meal}
          meal={meal}
          items={state[meal].items}
          status={state[meal].status}
          foods={index}
          commonFoods={commonFoods}
          onFoodsKnown={(added) =>
            setIndex((current) => new Map([...current, ...added.map((f) => [f.id, f] as const)]))
          }
          onChange={(status, items) =>
            setState((s) => ({
              ...s,
              [meal]: { status, items: status === "pending" ? planned[meal] : items },
            }))
          }
        />
      ))}
      <Card data-testid="eaten-total">
        <p className="text-lg font-semibold">
          Comido hoje: {formatNumber(totals.kcal, 0)} kcal · {formatNumber(totals.protein, 0)} g de
          proteína
        </p>
        <p className="text-muted-foreground">
          Meta: {formatNumber(targets.kcal, 0)} kcal · {formatNumber(targets.proteinG, 0)} g de
          proteína
        </p>
      </Card>
    </section>
  );
}
