import { describe, expect, it } from "vitest";
import { defaultWeekdays, isTrainingDay, normalizeWeekdays, weekdayOf } from "./weekdays";

describe("weekdayOf", () => {
  it("uses 1 for Monday and 7 for Sunday", () => {
    expect(weekdayOf("2026-12-14")).toBe(1); // Monday
    expect(weekdayOf("2026-12-18")).toBe(5); // Friday
    expect(weekdayOf("2026-12-19")).toBe(6); // Saturday
    expect(weekdayOf("2026-12-20")).toBe(7); // Sunday
  });
});

describe("isTrainingDay", () => {
  const mondayToFriday = [1, 2, 3, 4, 5];

  it("training Monday to Friday: Monday and Friday have a workout", () => {
    expect(isTrainingDay(mondayToFriday, "2026-12-14")).toBe(true);
    expect(isTrainingDay(mondayToFriday, "2026-12-18")).toBe(true);
  });

  it("training Monday to Friday: Saturday and Sunday are rest days", () => {
    expect(isTrainingDay(mondayToFriday, "2026-12-19")).toBe(false);
    expect(isTrainingDay(mondayToFriday, "2026-12-20")).toBe(false);
  });
});

describe("normalizeWeekdays", () => {
  it("sorts and drops repeats", () => {
    expect(normalizeWeekdays([5, 1, 3, 1])).toEqual([1, 3, 5]);
  });
});

describe("defaultWeekdays", () => {
  it("starts on Monday for each count", () => {
    expect(defaultWeekdays(2)).toEqual([1, 4]);
    expect(defaultWeekdays(3)).toEqual([1, 3, 5]);
    expect(defaultWeekdays(4)).toEqual([1, 2, 4, 5]);
    expect(defaultWeekdays(5)).toEqual([1, 2, 3, 4, 5]);
    expect(defaultWeekdays(6)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("each default has as many days as the count", () => {
    for (const count of [2, 3, 4, 5, 6] as const) {
      expect(defaultWeekdays(count)).toHaveLength(count);
    }
  });
});
