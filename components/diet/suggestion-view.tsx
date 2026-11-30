import { MenuView } from "@/components/diet/menu-view";
import { Card, CardTitle } from "@/components/ui/card";
import { formatNumber } from "@/lib/format";
import type { FoodIndex } from "@/lib/nutrition/foods";
import { describeChange, type Adjustment, type Targets } from "@/lib/nutrition/menu-adjust";

/**
 * The suggested menu: what changed compared with the menu the person registered, then the menu
 * itself (the registered one with the portions adjusted to the targets).
 */
export function SuggestionView({
  adjustment,
  foods,
  targets,
}: {
  adjustment: Adjustment;
  foods: FoodIndex;
  targets: Targets;
}) {
  const { changes, before, after } = adjustment;
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold">Cardápio sugerido</h2>
        <p className="text-muted-foreground">
          É o cardápio que você registrou, com as porções ajustadas para bater as suas metas.
        </p>
      </div>
      <Card data-testid="menu-changes">
        <CardTitle>O que mudou no seu cardápio</CardTitle>
        {changes.length === 0 ? (
          <p>Seu cardápio já está dentro das metas. Nada para mudar.</p>
        ) : (
          <ul className="list-disc space-y-1 pl-5">
            {changes.map((change, i) => (
              <li key={i}>{describeChange(change, foods)}</li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-muted-foreground" data-testid="menu-before-after">
          Antes: {formatNumber(before.kcal, 0)} kcal · {formatNumber(before.protein, 0)} g. Depois:{" "}
          {formatNumber(after.kcal, 0)} kcal · {formatNumber(after.protein, 0)} g. Meta:{" "}
          {formatNumber(targets.kcal, 0)} kcal · {formatNumber(targets.proteinG, 0)} g.
        </p>
        {!adjustment.proteinMet && (
          <p className="mt-2 text-muted-foreground">
            Com os limites de porção por refeição, a proteína não chegou na meta. Inclua mais fontes
            de proteína no seu cardápio.
          </p>
        )}
      </Card>
      <MenuView menu={adjustment.menu} foods={foods} targets={targets} />
    </div>
  );
}
