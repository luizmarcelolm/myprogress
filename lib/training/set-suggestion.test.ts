import { describe, expect, it } from "vitest";
import type { PerformedSet } from "./progression";
import { suggestSet } from "./set-suggestion";

const range = { plannedSets: 3, repMin: 8, repMax: 12, step: 2 };
const set = (n: number, weightKg: number, reps: number, effort: PerformedSet["effort"]) => ({
  setNumber: n,
  weightKg,
  reps,
  effort,
});

describe("first session of an exercise", () => {
  it("asks for the first load and aims for the top of the range", () => {
    expect(suggestSet({ history: null, doneToday: [], ...range })).toEqual({
      weightKg: null,
      reps: 12,
      calibrating: true,
    });
  });

  it("'easy' on set 1 makes set 2 heavier by one step", () => {
    const result = suggestSet({ history: null, doneToday: [set(1, 20, 12, "easy")], ...range });
    expect(result).toMatchObject({ weightKg: 22, calibrating: true });
  });

  it("'hard' on set 1 makes set 2 lighter by one step", () => {
    const result = suggestSet({ history: null, doneToday: [set(1, 20, 8, "hard")], ...range });
    expect(result.weightKg).toBe(18);
  });

  it("a body weight exercise never asks for a load", () => {
    expect(suggestSet({ history: null, doneToday: [], ...range, step: 0 }).weightKg).toBe(0);
  });
});

describe("exercise done before", () => {
  const history = [
    set(1, 20, 12, "on_point"),
    set(2, 20, 12, "on_point"),
    set(3, 20, 12, "on_point"),
  ];

  it("the next workout already comes with the heavier load (3 sets at the top)", () => {
    expect(suggestSet({ history, doneToday: [], ...range })).toEqual({
      weightKg: 22,
      reps: 8,
      calibrating: false,
    });
  });

  it("later sets of the day carry the load actually used", () => {
    const result = suggestSet({ history, doneToday: [set(1, 20, 8, "on_point")], ...range });
    expect(result.weightKg).toBe(20);
  });
});
