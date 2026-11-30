import { describe, expect, it } from "vitest";
import { CATALOG_BY_SLUG } from "./catalog";
import { generatePlan } from "./plan";
import { listSubstitutions } from "./substitutions";

const planWithout = (...equipment: string[]) =>
  generatePlan({
    trainingDays: 5,
    restrictions: ["knee", "shoulder"], // the 4.2 model of the scope
    unavailableEquipment: new Set(equipment),
    catalog: CATALOG_BY_SLUG,
  });

describe("listSubstitutions", () => {
  it("is empty while the gym has everything", () => {
    expect(listSubstitutions(planWithout(), "leg_press_machine", CATALOG_BY_SLUG)).toEqual([]);
  });

  it("names the exercise that entered, the one it replaced and keeps sets and repetitions", () => {
    const plan = planWithout("seated_row_machine");
    const [only, ...others] = listSubstitutions(plan, "seated_row_machine", CATALOG_BY_SLUG);
    expect(others).toEqual([]);
    expect(only?.original.slug).toBe("remada-sentada-maquina");
    expect(only?.substitute.equipment).not.toBe("seated_row_machine");
    expect([only?.sets, only?.repMin, only?.repMax]).toEqual([3, 8, 12]);
  });

  it("lists a pair once even when it appears on two training days", () => {
    const plan = planWithout("leg_press_machine");
    const pairs = listSubstitutions(plan, "leg_press_machine", CATALOG_BY_SLUG);
    const days = plan.days.filter((d) =>
      d.exercises.some((e) => e.substituteFor === "leg-press-parcial"),
    );
    expect(days.length).toBeGreaterThan(1);
    expect(new Set(pairs.map((p) => `${p.original.slug}>${p.substitute.slug}`)).size).toBe(
      pairs.length,
    );
  });

  it("only reports substitutions caused by the equipment asked about", () => {
    const plan = planWithout("seated_row_machine", "leg_press_machine");
    const rows = listSubstitutions(plan, "seated_row_machine", CATALOG_BY_SLUG);
    expect(rows.every((r) => r.original.equipment === "seated_row_machine")).toBe(true);
  });
});
