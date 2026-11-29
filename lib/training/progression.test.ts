import { describe, expect, it } from "vitest";
import {
  calibrateNextWeight,
  loadStepKg,
  suggestForNextSession,
  type Effort,
  type PerformedSet,
} from "./progression";

const sets = (reps: number[], weightKg = 20, effort: Effort = "on_point"): PerformedSet[] =>
  reps.map((r, i) => ({ setNumber: i + 1, weightKg, reps: r, effort }));

const range = { plannedSets: 3, repMin: 8, repMax: 12, step: 2 };

describe("double progression (docs/escopo.md 4.5)", () => {
  it("3 sets at the top of the range without 'hard' -> one step heavier, back to the bottom of the range", () => {
    expect(suggestForNextSession({ lastSets: sets([12, 12, 12]), ...range })).toEqual({
      weightKg: 22,
      reps: 8,
      outcome: "up",
    });
  });

  it("a set marked 'hard' blocks the increase", () => {
    const last = sets([12, 12, 12]);
    last[1] = { ...last[1]!, effort: "hard" };
    expect(suggestForNextSession({ lastSets: last, ...range }).outcome).toBe("keep");
  });

  it("2 sets below the minimum -> one step lighter", () => {
    expect(suggestForNextSession({ lastSets: sets([10, 7, 6]), ...range })).toEqual({
      weightKg: 18,
      reps: 8,
      outcome: "down",
    });
  });

  it("only 1 set below the minimum is not enough to go down", () => {
    expect(suggestForNextSession({ lastSets: sets([10, 10, 7]), ...range }).outcome).toBe("keep");
  });

  it("inside the range -> same load and one more repetition on the weakest set", () => {
    expect(suggestForNextSession({ lastSets: sets([10, 9, 9]), ...range })).toEqual({
      weightKg: 20,
      reps: 10,
      outcome: "keep",
    });
  });

  it("never asks for more than the top of the range", () => {
    expect(suggestForNextSession({ lastSets: sets([12, 12, 11]), ...range }).reps).toBe(12);
  });

  it("body weight exercises have no load to raise: keep the load, stay at the top", () => {
    const result = suggestForNextSession({
      lastSets: sets([12, 12, 12], 0),
      ...range,
      step: 0,
    });
    expect(result).toMatchObject({ weightKg: 0, outcome: "keep" });
  });

  it("a session calibrated mid-way only judges the sets done with the final load", () => {
    const last: PerformedSet[] = [
      { setNumber: 1, weightKg: 18, reps: 12, effort: "easy" },
      { setNumber: 2, weightKg: 20, reps: 12, effort: "on_point" },
      { setNumber: 3, weightKg: 20, reps: 12, effort: "on_point" },
    ];
    // Only 2 sets at 20 kg and 3 were planned: not all sets reached the top at that load.
    expect(suggestForNextSession({ lastSets: last, ...range })).toMatchObject({
      weightKg: 20,
      outcome: "keep",
    });
  });
});

describe("first session of an exercise (calibration)", () => {
  it("'easy' on set 1 -> set 2 is heavier by one step", () => {
    expect(calibrateNextWeight(20, "easy", 2)).toBe(22);
  });
  it("'hard' -> one step lighter, never below zero", () => {
    expect(calibrateNextWeight(20, "hard", 2)).toBe(18);
    expect(calibrateNextWeight(1, "hard", 2)).toBe(0);
  });
  it("'on point' keeps the load", () => {
    expect(calibrateNextWeight(20, "on_point", 2)).toBe(20);
  });
});

describe("load steps by equipment", () => {
  it("dumbbell +2 kg, barbell +2 kg in total, body weight none", () => {
    expect(loadStepKg("dumbbell", null)).toBe(2);
    expect(loadStepKg("barbell", null)).toBe(2);
    expect(loadStepKg("bodyweight", null)).toBe(0);
  });
  it("machines and cables use one plate, which the person informs once", () => {
    expect(loadStepKg("leg_press_machine", 5)).toBe(5);
    expect(loadStepKg("cable", 3.5)).toBe(3.5);
    expect(loadStepKg("leg_press_machine", null)).toBeNull();
  });
});
