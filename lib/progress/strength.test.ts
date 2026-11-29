import { describe, expect, it } from "vitest";
import { epley, isMainLift, strengthTrend, weeklyStrength } from "./strength";

describe("Epley (docs/escopo.md 6.1)", () => {
  it("load x (1 + reps / 30)", () => {
    expect(epley(20, 10)).toBeCloseTo(26.667, 3);
    expect(epley(60, 1)).toBeCloseTo(62, 6);
    expect(epley(0, 12)).toBe(0);
  });
});

describe("weekly strength", () => {
  it("keeps the best set of each main lift and ignores the other exercises", () => {
    const result = weeklyStrength([
      { slug: "supino-halteres", weightKg: 20, reps: 10 }, // 26.7
      { slug: "supino-halteres", weightKg: 22, reps: 8 }, // 27.9
      { slug: "supino-halteres", weightKg: 18, reps: 12 }, // 25.2
      { slug: "rosca-martelo", weightKg: 12, reps: 10 },
    ]);
    expect(result).toEqual({ "supino-halteres": 27.9 });
  });

  it("knows which exercises are main lifts", () => {
    expect(isMainLift("leg-press-parcial")).toBe(true);
    expect(isMainLift("elevacao-pelvica")).toBe(true);
    expect(isMainLift("elevacao-lateral")).toBe(false);
  });
});

describe("strength trend", () => {
  it("counts lifts that went up, stayed and dropped, only those trained in both weeks", () => {
    const trend = strengthTrend([
      {},
      { a: 30, b: 40, c: 50, d: 10 },
      { a: 31, b: 40, c: 49, e: 99 },
    ]);
    expect(trend.up).toEqual(["a"]);
    expect(trend.same).toEqual(["b"]);
    expect(trend.down).toEqual(["c"]);
  });

  it("flags lifts lower for two weeks in a row", () => {
    const trend = strengthTrend([
      { a: 35, b: 40, c: 30 },
      { a: 33, b: 38, c: 31 },
      { a: 31, b: 39, c: 29 },
    ]);
    // a: 35 -> 33 -> 31 (two drops). b: 40 -> 38 -> 39 (rose). c: 30 -> 31 -> 29 (one drop).
    expect(trend.decliningTwoWeeks).toEqual(["a"]);
    expect(trend.down).toEqual(["a", "c"]);
  });
});
