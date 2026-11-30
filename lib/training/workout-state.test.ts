import { describe, expect, it } from "vitest";
import {
  currentSlotIndex,
  exerciseForSlot,
  mergeLogged,
  orderSlots,
  parseSkipped,
  pendingCount,
  skipSlot,
  slotProgress,
} from "./workout-state";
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

describe("skipping an exercise (machine in use)", () => {
  const slots = [slot("a", 2), slot("b", 2), slot("c", 2)];
  const ids = (list: WorkoutSlot[]) => list.map((s) => s.planExerciseId);

  it("sends the skipped exercise to the end, keeping the rest in plan order", () => {
    expect(ids(orderSlots(slots, ["a"]))).toEqual(["b", "c", "a"]);
  });

  it("brings several skipped ones back in the order they were skipped", () => {
    expect(ids(orderSlots(slots, ["b", "a"]))).toEqual(["c", "b", "a"]);
  });

  it("skipping the same exercise again sends it to the very end", () => {
    expect(skipSlot(skipSlot(skipSlot([], "a"), "b"), "a")).toEqual(["b", "a"]);
  });

  it("goes to the next exercise and comes back to the skipped one, with its sets kept", () => {
    const done = [logged("a", 1)]; // one set of "a" before skipping it
    const order = orderSlots(slots, ["a"]);
    expect(order[currentSlotIndex(order, done)]?.planExerciseId).toBe("b");
    const afterOthers = [...done, logged("b", 1), logged("b", 2), logged("c", 1), logged("c", 2)];
    const current = order[currentSlotIndex(order, afterOthers)];
    expect(current?.planExerciseId).toBe("a");
    expect(slotProgress(current as WorkoutSlot, afterOthers).done).toBe(1); // continues at set 2
  });

  it("counts the exercises that still have sets", () => {
    expect(pendingCount(slots, [logged("a", 1), logged("a", 2)])).toBe(2);
  });

  it("ignores a damaged skipped list", () => {
    expect(parseSkipped(null)).toEqual([]);
    expect(parseSkipped("not json")).toEqual([]);
    expect(parseSkipped("[1, 2]")).toEqual([]);
    expect(parseSkipped('["a","b"]')).toEqual(["a", "b"]);
  });
});
