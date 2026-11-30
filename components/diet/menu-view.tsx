import { Card } from "@/components/ui/card";
import { CollapsibleCard } from "@/components/ui/collapsible-card";
import { formatNumber } from "@/lib/format";
import {
  MEALS,
  MEAL_LABELS,
  dayTotals,
  describeItem,
  sumTotals,
  type FoodIndex,
  type Menu,
} from "@/lib/nutrition/foods";

/** The menu, meal by meal, with calories and protein, and the day against the targets. */
export function MenuView({
  menu,
  foods,
  targets,
}: {
  menu: Menu;
  foods: FoodIndex;
  targets: { kcal: number; proteinG: number };
}) {
  const day = dayTotals(menu, foods);
  return (
    <div className="space-y-2" data-testid="menu-view">
      {MEALS.map((meal) => {
        const t = sumTotals(menu[meal], foods);
        return (
          <CollapsibleCard
            key={meal}
            data-testid={`menu-${meal}`}
            title={MEAL_LABELS[meal]}
            summary={`${formatNumber(t.kcal, 0)} kcal · ${formatNumber(t.protein, 0)} g de proteína`}
          >
            {menu[meal].length === 0 ? (
              <p className="text-muted-foreground">Sem alimentos.</p>
            ) : (
              <ul className="list-disc space-y-1 pl-5">
                {menu[meal].map((item, i) => (
                  <li key={`${item.foodId}-${i}`}>{describeItem(item, foods)}</li>
                ))}
              </ul>
            )}
          </CollapsibleCard>
        );
      })}
      <Card>
        <p className="text-lg font-semibold" data-testid="menu-day-total">
          Dia: {formatNumber(day.kcal, 0)} kcal · {formatNumber(day.protein, 0)} g de proteína
        </p>
        <p className="text-muted-foreground">
          Meta: {formatNumber(targets.kcal, 0)} kcal · {formatNumber(targets.proteinG, 0)} g de
          proteína
        </p>
      </Card>
    </div>
  );
}
