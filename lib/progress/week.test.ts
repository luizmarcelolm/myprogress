import { describe, expect, it } from "vitest";
import { weekStartOf } from "./week";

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
