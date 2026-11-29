import { describe, expect, it } from "vitest";
import { canSwap, isEquivalentGroup, swapForEquivalent } from "./equivalents";
import { item, seedFoodIndex } from "./fixtures";
import { itemTotals, type Food } from "./foods";
import { normalizeSearch } from "./normalize";

const foods = seedFoodIndex();
const food = (slug: string) => foods.get(slug) as Food;

describe("swap for an equivalent (docs/escopo.md 5.4)", () => {
  it("only protein, carbohydrate, fruit and dairy accept swaps, and only within the same group", () => {
    expect(canSwap(food("banana-prata"))).toBe(true);
    expect(canSwap(food("alface"))).toBe(false);
    expect(isEquivalentGroup(food("banana-prata"), food("maca"))).toBe(true);
    expect(isEquivalentGroup(food("banana-prata"), food("ovo-cozido"))).toBe(false);
    expect(isEquivalentGroup(food("banana-prata"), food("banana-prata"))).toBe(false);
  });

  it("recalculates the portion in a household measure with about the same calories", () => {
    const original = item("banana-prata", 1); // 73.5 kcal
    const swapped = swapForEquivalent(original, foods, food("maca"));
    expect(swapped.foodId).toBe("maca");
    expect(Number.isInteger(swapped.quantity)).toBe(true);
    const before = itemTotals(original, foods).kcal;
    const after = itemTotals(swapped, foods).kcal;
    expect(Math.abs(after - before)).toBeLessThanOrEqual(15);
  });

  it("scales the quantity for a much lighter food, with at least one measure", () => {
    const swapped = swapForEquivalent(
      item("arroz-branco", 4),
      foods,
      food("batata-inglesa-cozida"),
    );
    expect(swapped.quantity).toBeGreaterThanOrEqual(1);
    const kcal = itemTotals(swapped, foods).kcal;
    expect(Math.abs(kcal - 128)).toBeLessThan(40);
  });
});

describe("search text", () => {
  it("ignores case, accents and punctuation", () => {
    expect(normalizeSearch("  Pão, de FORMA ")).toBe("pao de forma");
    expect(normalizeSearch("Maçã")).toBe("maca");
    expect(normalizeSearch("Feijão-preto")).toBe("feijao preto");
  });
});
