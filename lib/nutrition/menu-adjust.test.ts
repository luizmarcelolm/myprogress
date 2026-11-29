import { describe, expect, it } from "vitest";
import { additionFoods, item, lowProteinDay, seedFoodIndex } from "./fixtures";
import { MEALS, dayTotals, emptyMenu, itemGrams, sumTotals, type Food, type Menu } from "./foods";
import { adjustMenu, describeChange, PROTEIN_TOLERANCE_G } from "./menu-adjust";

const foods = seedFoodIndex();
const additions = additionFoods(foods);
const owner = { kcal: 2060, proteinG: 104 }; // docs/escopo.md 5.1
const run = (menu: Menu, targets = owner) => adjustMenu({ menu, foods, targets, additions });

describe("menu adjustment (docs/escopo.md 5.3)", () => {
  it("raises the foods the person already eats first, and stops as soon as protein is met", () => {
    const result = run(lowProteinDay());
    const protein = result.changes.filter((c) => c.kind === "protein");
    expect(protein.length).toBeGreaterThan(0);
    expect(result.changes.some((c) => c.kind === "addition")).toBe(false);
    // Only foods that were already in the menu got bigger.
    const had = new Set(MEALS.flatMap((m) => lowProteinDay()[m].map((i) => `${m}:${i.foodId}`)));
    for (const c of protein) expect(had.has(`${c.meal}:${c.foodId}`), c.foodId).toBe(true);
    expect(result.proteinMet).toBe(true);
    expect(result.after.protein).toBeGreaterThanOrEqual(owner.proteinG - PROTEIN_TOLERANCE_G);
    expect(result.before.protein).toBeLessThan(owner.proteinG - PROTEIN_TOLERANCE_G);
  });

  it("starts with the breakfast egg: 1 -> 2 eggs, in the meal with the least protein", () => {
    const menu = lowProteinDay();
    const result = run(menu);
    const first = result.changes[0];
    expect(first).toMatchObject({ meal: "breakfast", foodId: "ovo-cozido", kind: "protein" });
    expect(describeChange(first as NonNullable<typeof first>, foods)).toMatch(
      /^\+\d ovos cozidos no café da manhã$/,
    );
  });

  it("respects the limit per meal: at most 3 eggs and 200 g of meat", () => {
    const menu: Menu = {
      ...emptyMenu(),
      breakfast: [item("ovo-cozido", 1)],
      lunch: [item("carne-patinho-grelhado", 1)],
    };
    const result = run(menu, { kcal: 2000, proteinG: 300 }); // impossible target: forces every limit
    for (const meal of MEALS) {
      for (const i of result.menu[meal]) {
        const food = foods.get(i.foodId) as Food;
        expect(itemGrams(i, foods), `${meal} ${food.slug}`).toBeLessThanOrEqual(
          food.maxPerMealG ?? 200,
        );
      }
    }
    const eggs = result.menu.breakfast.find((i) => i.foodId === "ovo-cozido");
    expect(eggs && itemGrams(eggs, foods)).toBeLessThanOrEqual(135); // 3 eggs of 45 g
  });

  it("when the foods already eaten cannot cover it, suggests ONE addition from the short list in the poorest meal", () => {
    // Both steaks are already at the 200 g limit, so step 1 has nothing left to raise.
    const menu: Menu = {
      breakfast: [item("pao-de-forma", 2), item("cafe", 1)],
      lunch: [
        item("arroz-branco", 4),
        item("feijao-carioca", 1),
        item("carne-patinho-grelhado", 2),
      ],
      snack: [item("banana-prata", 1)],
      dinner: [
        item("arroz-branco", 3),
        item("feijao-carioca", 1),
        item("carne-patinho-grelhado", 2),
      ],
    };
    const result = run(menu, { kcal: 2060, proteinG: 175 });
    const additionsMade = result.changes.filter((c) => c.kind === "addition");
    expect(additionsMade).toHaveLength(1);
    const added = additionsMade[0] as NonNullable<(typeof additionsMade)[0]>;
    expect(additions.map((f) => f.id)).toContain(added.foodId);
    // The poorest meal in protein is the snack (a banana only).
    expect(added.meal).toBe("snack");
    expect(result.after.protein).toBeGreaterThan(result.before.protein);
  });

  it("an empty day gets a single addition and nothing else crazy", () => {
    const result = run(emptyMenu());
    expect(result.changes.filter((c) => c.kind === "addition")).toHaveLength(1);
  });

  it("calories above the tolerance come down by whole measures of carbohydrate or fruit, never to zero", () => {
    const menu: Menu = {
      ...emptyMenu(),
      lunch: [item("arroz-branco", 12), item("frango-file-grelhado", 2)],
      snack: [item("pao-frances", 3)],
    };
    const result = run(menu, { kcal: 900, proteinG: 60 });
    const calorieChanges = result.changes.filter((c) => c.kind === "calories");
    expect(calorieChanges.length).toBeGreaterThan(0);
    // The bread is the biggest step, so it comes down first.
    expect(calorieChanges[0]).toMatchObject({ foodId: "pao-frances", delta: -2 });
    expect(result.caloriesMet).toBe(true);
    expect(result.after.kcal).toBeLessThan(result.before.kcal);
    for (const meal of MEALS) {
      for (const i of result.menu[meal]) expect(i.quantity).toBeGreaterThanOrEqual(1);
    }
    // Protein foods are not touched by the calorie step.
    expect(result.menu.lunch.find((i) => i.foodId === "frango-file-grelhado")?.quantity).toBe(2);
  });

  it("calories below the tolerance go up on carbohydrate and fruit, but never past twice what was registered", () => {
    const menu: Menu = {
      ...emptyMenu(),
      lunch: [item("arroz-branco", 2), item("frango-file-grelhado", 1)],
    };
    const result = run(menu, { kcal: 5000, proteinG: 30 });
    const rice = result.menu.lunch.find((i) => i.foodId === "arroz-branco");
    expect(rice?.quantity).toBe(4);
  });

  it("leaves a menu that is already on target alone", () => {
    const first = run(lowProteinDay());
    const again = run(first.menu);
    expect(again.changes.filter((c) => c.kind !== "calories")).toHaveLength(0);
  });

  it("does not change the original menu object", () => {
    const menu = lowProteinDay();
    const copy = JSON.stringify(menu);
    run(menu);
    expect(JSON.stringify(menu)).toBe(copy);
  });

  it("reports totals before and after", () => {
    const menu = lowProteinDay();
    const result = run(menu);
    expect(result.before).toEqual(dayTotals(menu, foods));
    expect(result.after).toEqual(dayTotals(result.menu, foods));
    expect(sumTotals(result.menu.breakfast, foods).protein).toBeGreaterThan(
      sumTotals(menu.breakfast, foods).protein,
    );
  });
});
