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
      advice: null,
    });
  });

  it("'easy' on set 1 keeps the numbers on set 2 and advises one step up", () => {
    const result = suggestSet({ history: null, doneToday: [set(1, 20, 12, "easy")], ...range });
    expect(result).toEqual({
      weightKg: 20,
      reps: 12,
      calibrating: true,
      advice: { direction: "up", weightKg: 22 },
    });
  });

  it("'hard' on set 1 keeps the numbers on set 2 and advises one step down", () => {
    const result = suggestSet({ history: null, doneToday: [set(1, 20, 8, "hard")], ...range });
    expect(result).toMatchObject({
      weightKg: 20,
      reps: 8,
      advice: { direction: "down", weightKg: 18 },
    });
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

  it("opens with the last load and repetitions, and advises going up (3 sets at the top)", () => {
    expect(suggestSet({ history, doneToday: [], ...range })).toEqual({
      weightKg: 20,
      reps: 12,
      calibrating: false,
      advice: { direction: "up", weightKg: 22 },
    });
  });

  it("inside the range: repeats the last set, without advice", () => {
    const inside = [set(1, 10, 12, "on_point"), set(2, 10, 11, "on_point"), set(3, 10, 10, "hard")];
    expect(suggestSet({ history: inside, doneToday: [], ...range })).toMatchObject({
      weightKg: 10,
      reps: 10,
      advice: null,
    });
  });

  it("2 sets below the minimum: repeats the last set and advises going down", () => {
    const below = [set(1, 10, 7, "hard"), set(2, 10, 7, "hard"), set(3, 10, 8, "hard")];
    expect(suggestSet({ history: below, doneToday: [], ...range })).toMatchObject({
      weightKg: 10,
      reps: 8,
      advice: { direction: "down", weightKg: 8 },
    });
  });

  it("after the rest, the next set carries the load and repetitions just done", () => {
    const result = suggestSet({ history, doneToday: [set(1, 22, 9, "on_point")], ...range });
    expect(result).toMatchObject({ weightKg: 22, reps: 9, advice: null }); // already went up
  });

  it("does not advise going up right after a hard set", () => {
    const result = suggestSet({ history, doneToday: [set(1, 20, 12, "hard")], ...range });
    expect(result.advice).toBeNull();
  });

  it("body weight: repeats the repetitions, never advises a load", () => {
    const body = [set(1, 0, 15, "easy")];
    expect(suggestSet({ history: body, doneToday: [], ...range, step: 0 })).toMatchObject({
      weightKg: 0,
      reps: 15,
      advice: null,
    });
  });
});
