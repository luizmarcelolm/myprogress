import { describe, expect, it } from "vitest";
import { currentSlotIndex, exerciseForSlot, mergeLogged, slotProgress } from "./workout-state";
import type { LoggedSet, WorkoutSlot } from "./workout-types";

const slot = (id: string, sets: number): WorkoutSlot => ({
  planExerciseId: id,
  sets,
  repMin: 8,
  repMax: 12,
  optionIds: [`${id}-planned`, `${id}-alt`],
});
const logged = (
  slotId: string,
  setNumber: number,
  exerciseId = `${slotId}-planned`,
): LoggedSet => ({
  id: `${slotId}-${setNumber}-${exerciseId}`,
  planExerciseId: slotId,
  exerciseId,
  setNumber,
  weightKg: 20,
  reps: 10,
  effort: "on_point",
});

describe("workout position", () => {
  const slots = [slot("a", 3), slot("b", 2)];

  it("starts at the first exercise and moves on when its sets are done", () => {
    expect(currentSlotIndex(slots, [])).toBe(0);
    expect(currentSlotIndex(slots, [logged("a", 1), logged("a", 2)])).toBe(0);
    expect(currentSlotIndex(slots, [logged("a", 1), logged("a", 2), logged("a", 3)])).toBe(1);
  });

  it("is finished (-1) when every exercise has all its sets", () => {
    const all = [1, 2, 3].map((n) => logged("a", n)).concat([1, 2].map((n) => logged("b", n)));
    expect(currentSlotIndex(slots, all)).toBe(-1);
  });

  it("counts progress per exercise", () => {
    expect(slotProgress(slot("a", 3), [logged("a", 1), logged("b", 1)])).toEqual({
      done: 1,
      complete: false,
    });
  });
});

describe("exercise of a slot", () => {
  it("uses the planned one, the swapped one after a reload, and the fresh choice first", () => {
    expect(exerciseForSlot(slot("a", 3), [], undefined)).toBe("a-planned");
    expect(exerciseForSlot(slot("a", 3), [logged("a", 1, "a-alt")], undefined)).toBe("a-alt");
    expect(exerciseForSlot(slot("a", 3), [logged("a", 1, "a-alt")], "a-planned")).toBe("a-planned");
  });
});

describe("merging logged sets", () => {
  it("never repeats a set that came from two places", () => {
    const one = logged("a", 1);
    expect(mergeLogged([one], [one, logged("a", 2)])).toHaveLength(2);
  });
});
