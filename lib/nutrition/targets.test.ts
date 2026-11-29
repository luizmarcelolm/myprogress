import { describe, expect, it } from "vitest";
import {
  calorieTarget,
  computeTargets,
  macroTargets,
  proteinTarget,
  restingEnergy,
  totalEnergy,
} from "./targets";

// The owner: man, 42 years, 65 kg, 165 cm, activity factor 1.55 (docs/escopo.md 5.1 and 9.1).
const owner = { sex: "male", weightKg: 65, heightCm: 165, age: 42, activityFactor: 1.55 } as const;

describe("owner values", () => {
  it("resting energy is 1.476 kcal (+-1)", () => {
    expect(Math.abs(restingEnergy(owner) - 1476)).toBeLessThanOrEqual(1);
  });
  it("total expenditure with factor 1.55 is 2.288", () => {
    expect(Math.round(totalEnergy(restingEnergy(owner), 1.55))).toBe(2288);
  });
  it("recomposition target is 2.060 kcal", () => {
    const r = restingEnergy(owner);
    expect(calorieTarget(totalEnergy(r, 1.55), r, "recomposition")).toBe(2060);
  });
  it("protein is 104 g", () => {
    expect(proteinTarget(65)).toBe(104);
  });
  it("computeTargets ties it together", () => {
    expect(computeTargets({ ...owner, goal: "recomposition" })).toEqual({
      resting: 1476,
      total: 2288,
      kcal: 2060,
      proteinG: 104,
    });
  });
});

describe("formula details", () => {
  it("uses the female constant (-161)", () => {
    expect(restingEnergy({ sex: "female", weightKg: 60, heightCm: 160, age: 30 })).toBe(
      600 + 1000 - 150 - 161,
    );
  });
  it("muscle gain adds 5% (the owner chose 5% within the 5-10% range)", () => {
    const r = restingEnergy(owner);
    expect(calorieTarget(totalEnergy(r, 1.55), r, "muscle_gain")).toBe(2400);
  });
  it("never goes below resting energy", () => {
    expect(calorieTarget(1000, 1500, "recomposition")).toBe(1500);
  });
  it("rejects an activity factor that is not in the table", () => {
    expect(() => totalEnergy(1500, 1.3)).toThrow();
  });
});

describe("fat and carbohydrate", () => {
  it("fat is 20% of the calories and carbohydrate is the rest (owner: 2.060 kcal, 104 g)", () => {
    // fat: 2060 x 0.2 / 9 = 45.8 -> 46 g; carbs: (2060 - 416 - 414) / 4 = 307.5 -> 308 g
    expect(macroTargets(2060, 104)).toEqual({ fatG: 46, carbG: 308 });
  });
  it("never negative", () => {
    expect(macroTargets(300, 100).carbG).toBe(0);
  });
});
