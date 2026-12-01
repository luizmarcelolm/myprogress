import { describe, expect, it } from "vitest";
import { monthLabel, monthOf, needsMonthlyPhoto, photoDateLabel } from "./month";

describe("progress photo month", () => {
  it("takes the month of a day", () => expect(monthOf("2026-12-01")).toBe("2026-12"));
  it("writes the month in Portuguese", () => {
    expect(monthLabel("2026-03")).toBe("Março de 2026");
    expect(monthLabel("2026-12")).toBe("Dezembro de 2026");
  });
  it("writes the date day first", () => expect(photoDateLabel("2026-12-01")).toBe("01/12/2026"));
  it("asks while the current month has no photo", () => {
    expect(needsMonthlyPhoto([], "2026-12-01")).toBe(true);
    expect(needsMonthlyPhoto(["2026-11"], "2026-12-01")).toBe(true);
    expect(needsMonthlyPhoto(["2026-11", "2026-12"], "2026-12-20")).toBe(false);
  });
  it("stays quiet for the month the person muted, and asks again in the next", () => {
    expect(needsMonthlyPhoto([], "2026-12-05", "2026-12")).toBe(false);
    expect(needsMonthlyPhoto([], "2027-01-01", "2026-12")).toBe(true);
  });
  it("asks again when the month turns", () => {
    expect(needsMonthlyPhoto(["2026-12"], "2027-01-01")).toBe(true);
  });
});
