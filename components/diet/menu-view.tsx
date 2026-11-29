import { Card, CardTitle } from "@/components/ui/card";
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
    <div className="space-y-3" data-testid="menu-view">
      {MEALS.map((meal) => {
        const t = sumTotals(menu[meal], foods);
        return (
          <Card key={meal} data-testid={`menu-${meal}`}>
            <CardTitle>{MEAL_LABELS[meal]}</CardTitle>
            {menu[meal].length === 0 ? (
              <p className="text-muted-foreground">Sem alimentos.</p>
            ) : (
              <ul className="list-disc space-y-1 pl-5">
                {menu[meal].map((item, i) => (
                  <li key={`${item.foodId}-${i}`}>{describeItem(item, foods)}</li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-sm text-muted-foreground">
              {formatNumber(t.kcal, 0)} kcal · {formatNumber(t.protein, 0)} g de proteína
            </p>
          </Card>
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
