"use client";

import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/format";
import { canSwap } from "@/lib/nutrition/equivalents";
import {
  describeItem,
  itemTotals,
  type Food,
  type FoodIndex,
  type MenuItem,
} from "@/lib/nutrition/foods";
import { MAX_QUANTITY } from "@/lib/schemas/diet";

type Props = {
  item: MenuItem;
  foods: FoodIndex;
  onChange: (item: MenuItem) => void;
  onRemove: () => void;
  onSwap: () => void;
};

/** One food of a meal: portion in household measures with - / +, measure choice, swap and remove. */
export function ItemRow({ item, foods, onChange, onRemove, onSwap }: Props) {
  const food = foods.get(item.foodId) as Food;
  const totals = itemTotals(item, foods);
  return (
    <li className="space-y-2 rounded-xl border p-3" data-testid="menu-item">
      <div>
        <p className="font-semibold" data-testid="item-name">
          {food.name}
        </p>
        <p className="text-muted-foreground" data-testid="item-portion">
          {describeItem(item, foods)}
        </p>
        <p className="text-sm text-muted-foreground">
          {formatNumber(totals.kcal, 0)} kcal · {formatNumber(totals.protein, 1)} g de proteína
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          aria-label={`Diminuir ${food.name}`}
          disabled={item.quantity <= 1}
          onClick={() => onChange({ ...item, quantity: item.quantity - 1 })}
        >
          <Minus aria-hidden className="size-6" />
        </Button>
        <span className="min-w-10 text-center text-xl font-bold" aria-live="polite">
          {item.quantity}
        </span>
        <Button
          variant="secondary"
          aria-label={`Aumentar ${food.name}`}
          disabled={item.quantity >= MAX_QUANTITY}
          onClick={() => onChange({ ...item, quantity: item.quantity + 1 })}
        >
          <Plus aria-hidden className="size-6" />
        </Button>
        {food.measures.length > 1 && (
          <select
            aria-label={`Medida de ${food.name}`}
            className="min-h-12 min-w-0 flex-1 rounded-xl border bg-card px-2 text-base"
            value={item.measureId}
            onChange={(e) => onChange({ ...item, measureId: e.target.value })}
          >
            {food.measures.map((m) => (
              <option key={m.id} value={m.id}>
                {m.labelMany}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="flex gap-2">
        {canSwap(food) && (
          <Button variant="secondary" className="min-h-12 flex-1 text-base" onClick={onSwap}>
            Trocar
          </Button>
        )}
        <Button variant="ghost" className="min-h-12 flex-1 text-base" onClick={onRemove}>
          Remover
        </Button>
      </div>
    </li>
  );
}
