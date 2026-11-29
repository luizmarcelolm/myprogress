import { describe, expect, it } from "vitest";
import { movingAverage, weeklyLatest, weeklyMax } from "./series";

describe("7-day moving average", () => {
  it("averages the days inside the window, counting only days with a value", () => {
    const result = movingAverage([
      { date: "2026-03-01", value: 66 },
      { date: "2026-03-02", value: 65 },
      { date: "2026-03-04", value: 64 },
    ]);
    expect(result.map((p) => p.average)).toEqual([66, 65.5, 65]);
  });

  it("drops values older than 7 days", () => {
    const result = movingAverage([
      { date: "2026-03-01", value: 70 },
      { date: "2026-03-08", value: 60 }, // 7 days later: the first value left the window
    ]);
    expect(result[1]?.average).toBe(60);
  });

  it("sorts by date first", () => {
    const result = movingAverage([
      { date: "2026-03-02", value: 64 },
      { date: "2026-03-01", value: 66 },
    ]);
    expect(result.map((p) => p.date)).toEqual(["2026-03-01", "2026-03-02"]);
  });
});

describe("weekly series", () => {
  const weekOf = (d: string) => (d < "2026-03-02" ? "2026-02-23" : "2026-03-02");
  const points = [
    { date: "2026-02-24", value: 91 },
    { date: "2026-02-28", value: 90.5 },
    { date: "2026-03-03", value: 90 },
  ];
  it("keeps the last waist of each week", () => {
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
