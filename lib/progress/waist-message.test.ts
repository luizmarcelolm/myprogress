import { describe, expect, it } from "vitest";
import { waistMessage } from "./waist-message";

describe("waistMessage", () => {
  it("matches the scope example: 8,5 cm above the ideal for 1,65 m", () => {
    expect(waistMessage(91, 165)).toEqual({
      sentence: "Sua cintura está 8,5 cm acima do ideal (82,5 cm para 1,65 m).",
      recommended: "recomposition",
    });
  });
  it("says the waist is within the ideal and recommends muscle gain", () => {
    expect(waistMessage(82, 165)).toEqual({
      sentence: "Sua cintura está dentro do ideal (82,5 cm para 1,65 m).",
      recommended: "muscle_gain",
    });
  });
});
