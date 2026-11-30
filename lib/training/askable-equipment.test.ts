import { describe, expect, it } from "vitest";
import { equipmentAnswersSchema } from "@/lib/schemas/equipment";
import { ASKABLE_EQUIPMENT, exampleExerciseSlug } from "./askable-equipment";
import { CATALOG_BY_SLUG } from "./catalog";
import { EQUIPMENT_LABELS, isAlwaysAvailable } from "./equipment";

describe("askable equipment", () => {
  it("never includes dumbbells or body weight, and every piece has a name and an example photo", () => {
    expect(ASKABLE_EQUIPMENT.some(isAlwaysAvailable)).toBe(false);
    for (const equipment of ASKABLE_EQUIPMENT) {
      expect(EQUIPMENT_LABELS[equipment], equipment).toBeDefined();
      const slug = exampleExerciseSlug(equipment);
      expect(slug && CATALOG_BY_SLUG.get(slug)?.equipment).toBe(equipment);
    }
  });

  it("accepts known equipment and refuses anything else", () => {
    expect(equipmentAnswersSchema.safeParse({ leg_press_machine: false }).success).toBe(true);
    expect(equipmentAnswersSchema.safeParse({ dumbbell: false }).success).toBe(false);
    expect(equipmentAnswersSchema.safeParse({ "'; drop table": true }).success).toBe(false);
  });
});
