import { describe, expect, it } from "vitest";
import { parseDecimal } from "./decimal";

describe("parseDecimal", () => {
  it("accepts comma and dot", () => {
    expect(parseDecimal("65,4")).toBe(65.4);
    expect(parseDecimal("65.4")).toBe(65.4);
    expect(parseDecimal(" 165 ")).toBe(165);
  });
  it("rejects junk", () => {
    for (const bad of ["", "abc", "6,5,4", "-5", "1e3", "65kg"]) {
      expect(Number.isNaN(parseDecimal(bad))).toBe(true);
    }
  });
});
