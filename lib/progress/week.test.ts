import { describe, expect, it } from "vitest";
import {
  addDays,
  isSunday,
  lastCompletedWeekStart,
  lastSunday,
  sundayOf,
  weekEnd,
  weekStartOf,
} from "./week";

describe("weekStartOf (Monday to Sunday)", () => {
  it("returns the Monday of the same week", () => {
    expect(weekStartOf("2026-03-02")).toBe("2026-03-02"); // Monday
    expect(weekStartOf("2026-03-04")).toBe("2026-03-02"); // Wednesday
    expect(weekStartOf("2026-03-08")).toBe("2026-03-02"); // Sunday
    expect(weekStartOf("2026-03-09")).toBe("2026-03-09"); // next Monday
  });
  it("crosses month and year boundaries", () => {
    expect(weekStartOf("2026-01-01")).toBe("2025-12-29");
  });
});

describe("week helpers", () => {
  it("moves days and finds the week that just ended", () => {
    expect(addDays("2026-03-30", 3)).toBe("2026-04-02");
    expect(addDays("2026-03-02", -1)).toBe("2026-03-01");
    expect(lastCompletedWeekStart("2026-03-04")).toBe("2026-02-23");
    expect(lastCompletedWeekStart("2026-03-02")).toBe("2026-02-23"); // on Monday too
    expect(weekEnd("2026-03-02")).toBe("2026-03-08");
    expect(isSunday("2026-03-08")).toBe(true);
    expect(isSunday("2026-03-02")).toBe(false);
    expect(sundayOf("2026-03-02")).toBe("2026-03-08"); // Monday -> that week's Sunday
    expect(sundayOf("2026-03-08")).toBe("2026-03-08");
  });
});

describe("lastSunday: the weigh-in day that is due", () => {
  it("is today on a Sunday and the Sunday before on any other day", () => {
    expect(lastSunday("2026-03-08")).toBe("2026-03-08"); // Sunday
    expect(lastSunday("2026-03-09")).toBe("2026-03-08"); // Monday
    expect(lastSunday("2026-03-14")).toBe("2026-03-08"); // Saturday
    expect(lastSunday("2026-03-02")).toBe("2026-03-01"); // Monday of the week before
  });
});
