import { describe, expect, it } from "vitest";
import { decideAdjustment, suggestGoalChange, type WeekMetrics } from "./adjust-rules";

const emptyStrength = { up: [], same: [], down: [], decliningTwoWeeks: [] };

const metrics = (overrides: Partial<WeekMetrics> = {}): WeekMetrics => ({
  weighIns: 1,
  weightChangePct: 0,
  previousWeightChangePct: 0,
  waistCm: null,
  waistLastWeekCm: null,
  waistTwoWeeksAgoCm: null,
  mealAdherencePct: 90,
  strength: emptyStrength,
  ...overrides,
});

const recomp = (m: Partial<WeekMetrics>, currentKcal = 2060) =>
  decideAdjustment({ goal: "recomposition", currentKcal, restingKcal: 1476, metrics: metrics(m) });
const gain = (m: Partial<WeekMetrics>, currentKcal = 2400) =>
  decideAdjustment({ goal: "muscle_gain", currentKcal, restingKcal: 1476, metrics: metrics(m) });

describe("recomposition (docs/escopo.md 6.3 and 9.1)", () => {
  it("losing 0.8% two Sundays in a row -> +150 kcal", () => {
    expect(recomp({ weightChangePct: -0.8, previousWeightChangePct: -0.7 })).toMatchObject({
      rule: "fast_loss",
      deltaKcal: 150,
      newKcal: 2210,
    });
  });

  it("losing 0.8% only this week waits for the next Sunday: one weigh-in is noisy", () => {
    for (const previousWeightChangePct of [0, -0.3, null]) {
      expect(recomp({ weightChangePct: -0.8, previousWeightChangePct })).toMatchObject({
        rule: "awaiting_second_week",
        deltaKcal: 0,
        newKcal: 2060,
      });
    }
  });

  it("losing exactly 0.5% is still fine (the rule says MORE than 0.5%)", () => {
    expect(recomp({ weightChangePct: -0.5, previousWeightChangePct: -0.5 }).rule).toBe("none");
  });

  it("strength falling two weeks in a row on 2+ lifts -> +150 kcal even if the scale is great", () => {
    const strength = { ...emptyStrength, decliningTwoWeeks: ["supino-halteres", "puxada-frontal"] };
    expect(recomp({ strength, weightChangePct: -0.2 })).toMatchObject({
      rule: "strength_declining",
      deltaKcal: 150,
    });
    // It wins over a rising scale too (it is the first rule).
    expect(recomp({ strength, weightChangePct: 0.4 }).rule).toBe("strength_declining");
  });

  it("one lift falling is not enough", () => {
    const strength = { ...emptyStrength, decliningTwoWeeks: ["supino-halteres"] };
    expect(recomp({ strength }).rule).toBe("none");
  });

  it("no Sunday weigh-in -> nothing is adjusted, whatever the other numbers say", () => {
    const decision = recomp({ weighIns: 0, weightChangePct: -2, previousWeightChangePct: -2 });
    expect(decision).toMatchObject({ rule: "insufficient_data", deltaKcal: 0, newKcal: 2060 });
    expect(recomp({ weighIns: 1, weightChangePct: -2, previousWeightChangePct: -2 }).rule).toBe(
      "fast_loss",
    );
  });

  it("adherence below 70% -> does not cut calories", () => {
    // Everything else says "cut": waist stuck for two weeks, weight not falling.
    const stuck = {
      waistCm: 90,
      waistLastWeekCm: 90.3,
      waistTwoWeeksAgoCm: 90.2,
      weightChangePct: 0,
    };
    expect(recomp({ ...stuck, mealAdherencePct: 90 }).rule).toBe("waist_stuck");
    expect(recomp({ ...stuck, mealAdherencePct: 60 })).toMatchObject({
      rule: "low_adherence",
      deltaKcal: 0,
    });
    // Same for a rising scale.
    const rising = { weightChangePct: 0.4, previousWeightChangePct: 0.4 };
    expect(recomp({ ...rising, mealAdherencePct: 60 }).rule).toBe("low_adherence");
    // Raising calories for fast loss still comes first.
    const falling = { weightChangePct: -0.9, previousWeightChangePct: -0.9 };
    expect(recomp({ ...falling, mealAdherencePct: 60 }).rule).toBe("fast_loss");
    // 70% exactly is not "below".
    expect(recomp({ ...rising, mealAdherencePct: 70 }).rule).toBe("weight_rising");
  });

  it("waist stuck (0.5 cm or less, two weeks in a row) and weight not falling -> -150 kcal", () => {
    const stuck = { waistCm: 90, waistLastWeekCm: 90.5, waistTwoWeeksAgoCm: 89.6 };
    expect(recomp({ ...stuck, weightChangePct: 0.1, previousWeightChangePct: 0 })).toMatchObject({
      rule: "waist_stuck",
      deltaKcal: -150,
      newKcal: 1910,
    });
    expect(recomp({ ...stuck, weightChangePct: -0.1 }).rule).toBe("none"); // the weight is falling
    // "Not falling" must hold on both Sundays: it fell the week before.
    expect(recomp({ ...stuck, weightChangePct: 0.1, previousWeightChangePct: -0.2 }).rule).toBe(
      "none",
    );
    expect(
      recomp({ waistCm: 90, waistLastWeekCm: 91, waistTwoWeeksAgoCm: 92, weightChangePct: 0 }).rule,
    ).toBe("none"); // waist is moving
    expect(
      recomp({ waistCm: 90, waistLastWeekCm: 90, waistTwoWeeksAgoCm: null, weightChangePct: 0 })
        .rule,
    ).toBe("none"); // needs 3 weeks
  });

  it("weight rising more than 0.25% two Sundays in a row -> -100 kcal", () => {
    expect(recomp({ weightChangePct: 0.3, previousWeightChangePct: 0.3 })).toMatchObject({
      rule: "weight_rising",
      deltaKcal: -100,
    });
    expect(recomp({ weightChangePct: 0.25, previousWeightChangePct: 0.25 }).rule).toBe("none");
    expect(recomp({ weightChangePct: 0.3, previousWeightChangePct: 0 }).rule).toBe(
      "awaiting_second_week",
    );
  });

  it("calories never go below the resting energy (TMB)", () => {
    const rising = { weightChangePct: 0.3, previousWeightChangePct: 0.3 };
    expect(recomp(rising, 1500)).toMatchObject({ deltaKcal: -24, newKcal: 1476, atFloor: true });
    expect(recomp(rising, 1476)).toMatchObject({ deltaKcal: 0, newKcal: 1476, atFloor: true });
    // Already under the floor: a cut never turns into a raise.
    expect(recomp(rising, 1400)).toMatchObject({ deltaKcal: 0, newKcal: 1400 });
    // The floor does not block raises.
    expect(recomp({ weightChangePct: -0.9, previousWeightChangePct: -0.9 }, 1476).newKcal).toBe(
      1626,
    );
  });

  it("no comparison yet (first week) -> no weight rule fires", () => {
    expect(recomp({ weightChangePct: null, previousWeightChangePct: null }).rule).toBe("none");
  });
});

describe("muscle gain (docs/escopo.md 6.4)", () => {
  it("gaining below 0.1% two weeks in a row -> +150 kcal", () => {
    expect(gain({ weightChangePct: 0.05, previousWeightChangePct: -0.1 })).toMatchObject({
      rule: "gain_too_slow",
      deltaKcal: 150,
    });
    expect(gain({ weightChangePct: 0.05, previousWeightChangePct: 0.3 }).rule).toBe("none");
    expect(gain({ weightChangePct: 0.05, previousWeightChangePct: null }).rule).toBe("none");
  });

  it("gaining more than 0.5% two Sundays in a row -> -100 kcal", () => {
    expect(gain({ weightChangePct: 0.7, previousWeightChangePct: 0.6 })).toMatchObject({
      rule: "gain_too_fast",
      deltaKcal: -100,
    });
    expect(gain({ weightChangePct: 0.5, previousWeightChangePct: 0.5 }).rule).toBe("none");
    expect(gain({ weightChangePct: 0.7, previousWeightChangePct: 0.2 }).rule).toBe(
      "awaiting_second_week",
    );
  });

  it("waist up more than 1 cm in two weeks -> -100 kcal", () => {
    expect(gain({ weightChangePct: 0.3, waistCm: 91.5, waistTwoWeeksAgoCm: 90 })).toMatchObject({
      rule: "waist_rising",
      deltaKcal: -100,
    });
    expect(gain({ weightChangePct: 0.3, waistCm: 91, waistTwoWeeksAgoCm: 90 }).rule).toBe("none");
  });

  it("also needs the Sunday weigh-in", () => {
    expect(gain({ weighIns: 0, weightChangePct: 1.5 }).rule).toBe("insufficient_data");
  });

  it("does not use the adherence or strength rules of the recomposition profile", () => {
    const strength = { ...emptyStrength, decliningTwoWeeks: ["a", "b", "c"] };
    expect(gain({ mealAdherencePct: 10, strength, weightChangePct: 0.3 }).rule).toBe("none");
  });
});

describe("profile change suggestions (docs/escopo.md 6.5 and 9.1)", () => {
  it("recomposition -> muscle gain after a ratio of 0.50 or less two weeks in a row", () => {
    expect(
      suggestGoalChange({ goal: "recomposition", ratioNow: 82 / 165, ratioLastWeek: 81 / 165 }),
    ).toBe("muscle_gain");
    expect(suggestGoalChange({ goal: "recomposition", ratioNow: 0.5, ratioLastWeek: 0.5 })).toBe(
      "muscle_gain",
    );
    expect(
      suggestGoalChange({ goal: "recomposition", ratioNow: 0.49, ratioLastWeek: 0.52 }),
    ).toBeNull();
    expect(
      suggestGoalChange({ goal: "recomposition", ratioNow: 0.49, ratioLastWeek: null }),
    ).toBeNull();
  });

  it("muscle gain -> recomposition when the ratio goes above 0.53", () => {
    expect(suggestGoalChange({ goal: "muscle_gain", ratioNow: 0.54, ratioLastWeek: null })).toBe(
      "recomposition",
    );
    expect(
      suggestGoalChange({ goal: "muscle_gain", ratioNow: 0.53, ratioLastWeek: null }),
    ).toBeNull();
  });
});
