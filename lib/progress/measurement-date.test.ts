import { describe, expect, it } from "vitest";
import { isValidMeasurementDate } from "./measurement-date";

describe("isValidMeasurementDate", () => {
  const today = "2026-03-10";

  it("accepts today and past days", () => {
    expect(isValidMeasurementDate("2026-03-10", today)).toBe(true);
    expect(isValidMeasurementDate("2026-03-01", today)).toBe(true);
  });

  it("refuses the future", () => {
    expect(isValidMeasurementDate("2026-03-11", today)).toBe(false);
  });

  it("refuses days that do not exist and badly written dates", () => {
    expect(isValidMeasurementDate("2026-02-30", today)).toBe(false);
    expect(isValidMeasurementDate("10/03/2026", today)).toBe(false);
    expect(isValidMeasurementDate("", today)).toBe(false);
  });

  it("refuses dates more than a year back (probably a typo)", () => {
    expect(isValidMeasurementDate("2025-03-10", today)).toBe(true);
    expect(isValidMeasurementDate("2025-03-09", today)).toBe(false);
  });
});
