import { describe, expect, it } from "vitest";
import { idealWaistCm, recommendGoal, waistExcessCm, waistHeightRatio } from "./waist-height";

describe("waist-to-height ratio", () => {
  it("91/165 is 0.55 and recommends recomposition", () => {
    expect(waistHeightRatio(91, 165)).toBeCloseTo(0.5515, 3);
    expect(recommendGoal(91, 165)).toBe("recomposition");
  });
  it("82/165 recommends muscle gain", () => {
    expect(recommendGoal(82, 165)).toBe("muscle_gain");
  });
  it("exactly 0.50 counts as 0.50 or less", () => {
    expect(recommendGoal(82.5, 165)).toBe("muscle_gain");
  });
  it("ideal waist for 1.65 m is 82.5 cm; 91 cm is 8.5 cm above", () => {
    expect(idealWaistCm(165)).toBe(82.5);
    expect(waistExcessCm(91, 165)).toBe(8.5);
  });
});
