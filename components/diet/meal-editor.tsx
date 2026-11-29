"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { swapForEquivalent } from "@/lib/nutrition/equivalents";
import type { Food, FoodIndex, MenuItem } from "@/lib/nutrition/foods";
import { MAX_ITEMS_PER_MEAL } from "@/lib/schemas/diet";
import { FoodPicker } from "./food-picker";
import { ItemRow } from "./item-row";

type Props = {
  items: MenuItem[];
  foods: FoodIndex;
  commonFoods: Food[];
  onChange: (items: MenuItem[]) => void;
  /** Called with foods found through the search, so the parent can show them. */
  onFoodsKnown: (foods: Food[]) => void;
};

type Picking = { mode: "add" } | { mode: "swap"; index: number } | null;

/** Edits the foods of one meal: change portions, swap for an equivalent, remove, add. */
export function MealEditor({ items, foods, commonFoods, onChange, onFoodsKnown }: Props) {
  const [picking, setPicking] = useState<Picking>(null);

  function pick(food: Food) {
    onFoodsKnown([food]);
    const measure = food.measures[0];
    if (!measure || !picking) return;
    if (picking.mode === "add") {
      onChange([...items, { foodId: food.id, measureId: measure.id, quantity: 1 }]);
    } else {
      const target = items[picking.index];
      if (target) {
        const next = [...items];
        next[picking.index] = swapForEquivalent(target, new Map([...foods, [food.id, food]]), food);
        onChange(next);
      }
    }
    setPicking(null);
  }

  const swapping = picking?.mode === "swap" ? items[picking.index] : undefined;
  const swappingFood = swapping ? foods.get(swapping.foodId) : undefined;
  const swapGroup = swappingFood?.group;

  return (
    <div className="space-y-3">
      {items.length === 0 && <p className="text-muted-foreground">Nenhum alimento ainda.</p>}
      <ul className="space-y-3" aria-label="Alimentos da refeição">
        {items.map((item, index) => (
          <ItemRow
            key={`${item.foodId}-${index}`}
            item={item}
            foods={foods}
            onChange={(updated) => onChange(items.map((it, i) => (i === index ? updated : it)))}
            onRemove={() => onChange(items.filter((_, i) => i !== index))}
            onSwap={() => setPicking({ mode: "swap", index })}
          />
        ))}
      </ul>
      {picking ? (
        <FoodPicker
          commonFoods={commonFoods}
          group={
            swapGroup && swapGroup !== "vegetable"
              ? (swapGroup as "protein" | "carb" | "fruit" | "dairy")
              : undefined
          }
          excludeId={swapping?.foodId}
          onPick={pick}
          onClose={() => setPicking(null)}
        />
      ) : (
        <Button
          variant="secondary"
          size="full"
          disabled={items.length >= MAX_ITEMS_PER_MEAL}
          onClick={() => setPicking({ mode: "add" })}
        >
          Adicionar alimento
        </Button>
      )}
    </div>
  );
}
