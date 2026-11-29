import { describe, expect, it } from "vitest";
import { ageOn, todayInSaoPaulo } from "./age";

describe("ageOn", () => {
  it("counts whole years", () => {
    expect(ageOn("1984-06-15", "2026-06-14")).toBe(41);
    expect(ageOn("1984-06-15", "2026-06-15")).toBe(42);
    expect(ageOn("1984-06-15", "2026-12-31")).toBe(42);
  });
});

describe("todayInSaoPaulo", () => {
  it("uses the Sao Paulo calendar day, not UTC", () => {
    expect(todayInSaoPaulo(new Date("2026-03-10T02:30:00Z"))).toBe("2026-03-09");
    expect(todayInSaoPaulo(new Date("2026-03-10T12:00:00Z"))).toBe("2026-03-10");
  });
});
