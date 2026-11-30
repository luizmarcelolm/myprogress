import { describe, expect, it } from "vitest";
import { nextWorkout, sessionsForPlan, type HistorySession, type SessionRef } from "./next-workout";

const days = [
  { id: "d1", order: 1 },
  { id: "d2", order: 2 },
  { id: "d3", order: 3 },
];
const at = (iso: string) => new Date(`${iso}T10:00:00Z`);
const session = (planDayId: string, day: string, finished: boolean): SessionRef => ({
  planDayId,
  startedAt: at(day),
  finishedAt: finished ? at(day) : null,
});

describe("today's workout (docs/escopo.md 4.7)", () => {
  it("starts with the first day when nothing was done yet", () => {
    expect(nextWorkout(days, [])).toEqual({ dayId: "d1", resume: false });
  });

  it("moves on to the next day after a finished workout", () => {
    expect(nextWorkout(days, [session("d1", "2026-03-02", true)])).toEqual({
      dayId: "d2",
      resume: false,
    });
  });

  it("an unfinished workout stays as today's workout on the next training day", () => {
    const sessions = [session("d1", "2026-03-02", true), session("d2", "2026-03-03", false)];
    expect(nextWorkout(days, sessions)).toEqual({ dayId: "d2", resume: true });
  });

  it("wraps around after the last day", () => {
    const sessions = [session("d2", "2026-03-02", true), session("d3", "2026-03-03", true)];
    expect(nextWorkout(days, sessions)).toEqual({ dayId: "d1", resume: false });
  });

  it("uses the most recent session, whatever the order of the list", () => {
    const sessions = [session("d3", "2026-03-05", true), session("d1", "2026-03-01", true)];
    expect(nextWorkout(days, sessions)).toEqual({ dayId: "d1", resume: false });
  });

  it("ignores sessions of days that are not in the active plan", () => {
    expect(nextWorkout(days, [session("old", "2026-03-02", true)])).toEqual({
      dayId: "d1",
      resume: false,
    });
  });

  it("has no workout without plan days", () => {
    expect(nextWorkout([], [])).toBeNull();
  });
});

describe("redoing today's workout", () => {
  it("a second session of the same day does not move the sequence forward", () => {
    const sessions = [session("d1", "2026-03-02", true), session("d1", "2026-03-02", true)];
    expect(nextWorkout(days, sessions)).toEqual({ dayId: "d2", resume: false });
  });

  it("a redo left unfinished is the workout that continues", () => {
    const sessions = [
      session("d1", "2026-03-02", true),
      { ...session("d1", "2026-03-02", false), startedAt: new Date("2026-03-02T18:00:00Z") },
    ];
    expect(nextWorkout(days, sessions)).toEqual({ dayId: "d1", resume: true });
  });
});

describe("sequence after the plan is rebuilt", () => {
  const rebuilt = [
    { id: "n1", order: 1 },
    { id: "n2", order: 2 },
    { id: "n3", order: 3 },
  ];
  const old = (
    planDayId: string,
    dayOrder: number,
    split: string,
    finished = true,
  ): HistorySession => ({
    ...session(planDayId, "2026-03-02", finished),
    dayOrder,
    split,
  });

  it("a finished workout of the old plan counts as the same day of the new one (same split)", () => {
    const sessions = sessionsForPlan(rebuilt, "full_body", [old("d2", 2, "full_body")]);
    expect(nextWorkout(rebuilt, sessions)).toEqual({ dayId: "n3", resume: false });
  });

  it("starts again from the first day when the split changed", () => {
    const sessions = sessionsForPlan(rebuilt, "full_body", [old("d2", 2, "upper_lower")]);
    expect(nextWorkout(rebuilt, sessions)).toEqual({ dayId: "n1", resume: false });
  });

  it("does not move an unfinished workout of the old plan to the new one", () => {
    const [kept] = sessionsForPlan(rebuilt, "full_body", [old("d2", 2, "full_body", false)]);
    expect(kept?.planDayId).toBe("d2");
  });

  it("keeps sessions of the current plan as they are", () => {
    const [kept] = sessionsForPlan(rebuilt, "full_body", [old("n2", 2, "full_body")]);
    expect(kept?.planDayId).toBe("n2");
  });
});
