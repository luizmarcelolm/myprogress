import { describe, expect, it } from "vitest";
import { weeklyLatest, weeklyMax } from "./series";

describe("weekly series", () => {
  const weekOf = (d: string) => (d < "2026-03-02" ? "2026-02-23" : "2026-03-02");
  const points = [
    { date: "2026-02-24", value: 91 },
    { date: "2026-02-28", value: 90.5 },
    { date: "2026-03-03", value: 90 },
  ];
  it("keeps the last value (weight or waist) of each week", () => {
    expect(weeklyLatest(points, weekOf)).toEqual([
      { week: "2026-02-23", value: 90.5 },
      { week: "2026-03-02", value: 90 },
    ]);
  });
  it("keeps the heaviest load of each week", () => {
    expect(
      weeklyMax(
        [
          { date: "2026-02-24", value: 20 },
          { date: "2026-02-26", value: 22 },
          { date: "2026-03-03", value: 21 },
        ],
        weekOf,
      ),
    ).toEqual([
      { week: "2026-02-23", value: 22 },
      { week: "2026-03-02", value: 21 },
    ]);
  });
});
