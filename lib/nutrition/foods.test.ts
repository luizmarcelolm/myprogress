import { describe, expect, it } from "vitest";
import seedFoods from "../../db/seed/data/foods.json";
import { item, seedFoodIndex } from "./fixtures";
import {
  describeItem,
  itemGrams,
  itemTotals,
  sumTotals,
  type Food,
  type FoodIndex,
  type MenuItem,
} from "./foods";

const foods: FoodIndex = seedFoodIndex();
const food = (slug: string) => foods.get(slug) as Food;

describe("household measure -> grams -> calories and protein", () => {
  // Grams from the IBGE table, values per 100 g from the TACO 4 (milk from USDA).
  const cases: [string, MenuItem, number, number, number][] = [
    // 1 ovo cozido = 45 g; TACO 488: 146 kcal and 13.3 g protein per 100 g
    ["1 ovo cozido", item("ovo-cozido", 1), 45, 65.7, 5.985],
    // 4 colheres de sopa de arroz = 100 g; TACO 3: 128 kcal, 2.5 g
    ["4 colheres de arroz", item("arroz-branco", 4), 100, 128, 2.5],
    // 1 fatia de pão de forma = 25 g; TACO 52: 253 kcal, 9.4 g
    ["1 fatia de pão de forma", item("pao-de-forma", 1), 25, 63.25, 2.35],
    // 1 banana prata = 75 g; TACO 182: 98 kcal, 1.3 g
    ["1 banana", item("banana-prata", 1), 75, 73.5, 0.975],
    // 1 copo de leite = 150 g; USDA 172217: 61 kcal, 3.15 g
    ["1 copo de leite", item("leite-integral", 1), 150, 91.5, 4.725],
    // 1 filé de frango grelhado = 100 g; TACO 410: 159 kcal, 32 g
    ["1 filé de frango", item("frango-file-grelhado", 1), 100, 159, 32],
  ];

  it.each(cases)("%s", (_name, menuItem, grams, kcal, protein) => {
    expect(itemGrams(menuItem, foods)).toBeCloseTo(grams, 6);
    const totals = itemTotals(menuItem, foods);
    expect(totals.kcal).toBeCloseTo(kcal, 6);
    expect(totals.protein).toBeCloseTo(protein, 6);
  });

  it("sums a meal", () => {
    const total = sumTotals([item("ovo-cozido", 2), item("pao-de-forma", 2)], foods);
    expect(total.kcal).toBeCloseTo(65.7 * 2 + 63.25 * 2, 6);
    expect(total.protein).toBeCloseTo(5.985 * 2 + 2.35 * 2, 6);
  });
});

describe("portion text", () => {
  it("uses the measure as the food when it is the food itself, and names the food otherwise", () => {
    expect(describeItem(item("ovo-cozido", 1), foods)).toBe("1 ovo cozido");
    expect(describeItem(item("ovo-cozido", 2), foods)).toBe("2 ovos cozidos");
    expect(describeItem(item("arroz-branco", 4), foods)).toBe(
      "4 colheres de sopa de arroz branco cozido",
    );
    expect(describeItem(item("pao-de-forma", 1), foods)).toBe("1 fatia de pão de forma");
  });
});

describe("seed data", () => {
  it("flags protein sources as 10 g or more of protein per common portion (eggs by the scope)", () => {
    expect(food("ovo-cozido").proteinSource).toBe(true);
    expect(food("ovo-frito").proteinSource).toBe(true);
    expect(food("frango-file-grelhado").proteinSource).toBe(true);
    expect(food("arroz-branco").proteinSource).toBe(false);
    expect(food("banana-prata").proteinSource).toBe(false);
  });

  it("has about 70 foods, each with at least one measure and a TACO or USDA source", () => {
    expect(seedFoods.length).toBeGreaterThanOrEqual(65);
    for (const f of seedFoods) {
      expect(f.measures.length, f.slug).toBeGreaterThan(0);
      expect(["taco", "usda"]).toContain(f.source);
      expect(f.kcal, f.slug).toBeGreaterThan(0);
    }
  });

  it("only milk and kefir come from USDA (the TACO has no values for them)", () => {
    expect(
      seedFoods
        .filter((f) => f.source === "usda")
        .map((f) => f.slug)
        .sort(),
    ).toEqual(["kefir", "leite-desnatado", "leite-integral"]);
  });
});
