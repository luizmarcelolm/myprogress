"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  MEALS,
  MEAL_LABELS,
  dayTotals,
  emptyMenu,
  type Food,
  type FoodIndex,
  type Menu,
  type MenuItem,
} from "@/lib/nutrition/foods";
import { formatNumber } from "@/lib/format";
import { useHydrated } from "@/lib/use-hydrated";
import { saveMenuAction } from "@/server/diet-actions";
import { MealEditor } from "./meal-editor";

type Props = {
  commonFoods: Food[];
  /** Foods already in `initialMenu`. */
  initialFoods?: Food[];
  initialMenu?: Menu;
  /** "setup": step 6 of the first-time setup. "redo": the person is rebuilding the menu later. */
  mode: "setup" | "redo";
};

/** Registers what the person eats today, one meal at a time (docs/escopo.md 3.2, step 6). */
export function DietSetup({ commonFoods, initialFoods = [], initialMenu, mode }: Props) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [step, setStep] = useState(0);
  const [menu, setMenu] = useState<Menu>(initialMenu ?? emptyMenu());
  const [known, setKnown] = useState<FoodIndex>(
    () => new Map([...commonFoods, ...initialFoods].map((f) => [f.id, f])),
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const meal = MEALS[step] as (typeof MEALS)[number];
  const last = step === MEALS.length - 1;

  const setItems = (items: MenuItem[]) => {
    setMenu((m) => ({ ...m, [meal]: items }));
    setError(null);
  };

  function save() {
    if (MEALS.every((m) => menu[m].length === 0))
      return setError("Registre pelo menos um alimento.");
    startTransition(async () => {
      const result = await saveMenuAction(menu);
      if ("error" in result) return setError(result.error);
      if (mode === "setup") router.refresh();
      else router.push("/plano/ajuste");
    });
  }

  const totals = dayTotals(menu, known);
  return (
    <div className="space-y-5">
      <p className="text-muted-foreground">
        {mode === "setup" ? "Passo 6 de 6 · " : ""}Refeição {step + 1} de {MEALS.length}
      </p>
      <h1 className="text-3xl font-bold">{MEAL_LABELS[meal]}</h1>
      <p className="text-muted-foreground">Marque o que você come hoje nessa refeição.</p>

      <fieldset disabled={!hydrated || pending} className="space-y-5">
        <MealEditor
          items={menu[meal]}
          foods={known}
          commonFoods={commonFoods}
          onChange={setItems}
          onFoodsKnown={(foods) =>
            setKnown((k) => new Map([...k, ...foods.map((f) => [f.id, f] as const)]))
          }
        />
        <p className="text-muted-foreground" data-testid="running-total">
          Dia até agora: {formatNumber(totals.kcal, 0)} kcal · {formatNumber(totals.protein, 0)} g
          de proteína
        </p>
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
        {last ? (
          <Button size="full" onClick={save}>
            Salvar
          </Button>
        ) : (
          <Button size="full" onClick={() => setStep(step + 1)}>
            Continuar
          </Button>
        )}
        {step > 0 && (
          <Button size="full" variant="ghost" onClick={() => setStep(step - 1)}>
            Voltar
          </Button>
        )}
      </fieldset>
    </div>
  );
}
