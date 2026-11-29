"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Food, FoodGroup } from "@/lib/nutrition/foods";
import { searchFoodsAction } from "@/server/diet-actions";

type Props = {
  /** The most common foods, shown as buttons. */
  commonFoods: Food[];
  /** Only foods of this group (used when swapping for an equivalent). */
  group?: Extract<FoodGroup, "protein" | "carb" | "fruit" | "dairy">;
  excludeId?: string;
  onPick: (food: Food) => void;
  onClose: () => void;
};

const MIN_QUERY = 2;

/** Buttons with the most common foods plus a search over the whole TACO. */
export function FoodPicker({ commonFoods, group, excludeId, onPick, onClose }: Props) {
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{ query: string; foods: Food[] } | null>(null);
  const text = query.trim();

  useEffect(() => {
    if (text.length < MIN_QUERY) return;
    const timer = window.setTimeout(async () => {
      const foods = await searchFoodsAction({ query: text, group });
      setFound({ query: text, foods });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [text, group]);

  const common = commonFoods.filter((f) => f.id !== excludeId && (!group || f.group === group));
  const results =
    found && found.query === text ? found.foods.filter((f) => f.id !== excludeId) : null;

  return (
    <div className="space-y-3 rounded-2xl border bg-card p-4" data-testid="food-picker">
      <Input
        aria-label="Buscar alimento"
        placeholder="Buscar alimento (ex.: frango, queijo)"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        autoFocus
      />
      {text.length >= MIN_QUERY ? (
        <ul className="space-y-2" aria-label="Resultados">
          {results === null && <li className="text-muted-foreground">Buscando...</li>}
          {results?.length === 0 && <li className="text-muted-foreground">Nada encontrado.</li>}
          {results?.map((food) => (
            <li key={food.id}>
              <Button
                variant="secondary"
                size="full"
                className="justify-start text-left"
                onClick={() => onPick(food)}
              >
                {food.name}
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-wrap gap-2" aria-label="Alimentos comuns">
          {common.map((food) => (
            <Button
              key={food.id}
              variant="secondary"
              className="min-h-12 px-4 text-base"
              onClick={() => onPick(food)}
            >
              {food.name}
            </Button>
          ))}
        </div>
      )}
      <Button variant="ghost" size="full" onClick={onClose}>
        Fechar
      </Button>
    </div>
  );
}
