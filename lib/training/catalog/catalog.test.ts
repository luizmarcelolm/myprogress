import { describe, expect, it } from "vitest";
import { isAlwaysAvailable } from "../equipment";
import { restSeconds } from "../rest";
import { CATALOG, CATALOG_BY_SLUG } from "./index";

describe("catalog integrity", () => {
  it("has unique slugs and source ids", () => {
    expect(new Set(CATALOG.map((e) => e.slug)).size).toBe(CATALOG.length);
    expect(new Set(CATALOG.map((e) => e.sourceId)).size).toBe(CATALOG.length);
  });

  it("every exercise has a Portuguese name, instructions and joint tags", () => {
    for (const e of CATALOG) {
      expect(e.namePt.length, e.slug).toBeGreaterThan(2);
      expect(e.instructionsPt.length, e.slug).toBeGreaterThan(0);
      expect(["low", "medium", "high"]).toContain(e.kneeLoad);
      expect(["low", "medium", "high"]).toContain(e.shoulderLoad);
    }
  });

  it("substitutes exist, train the same muscle and never point to themselves", () => {
    for (const e of CATALOG) {
      for (const sub of e.substitutes) {
        const target = CATALOG_BY_SLUG.get(sub);
        expect(target, `${e.slug} -> ${sub}`).toBeDefined();
        expect(sub).not.toBe(e.slug);
        expect(target?.primaryMuscle, `${e.slug} -> ${sub}`).toBe(e.primaryMuscle);
      }
    }
  });

  it("every exercise that needs a machine has a fallback that needs none and is safe for knee and shoulder", () => {
    for (const e of CATALOG) {
      if (isAlwaysAvailable(e.equipment)) continue;
      const fallback = e.substitutes
        .map((s) => CATALOG_BY_SLUG.get(s))
        .find(
          (s) =>
            s && isAlwaysAvailable(s.equipment) && s.kneeLoad === "low" && s.shoulderLoad === "low",
        );
      expect(fallback, `${e.slug} has no machine-free, low-load fallback`).toBeDefined();
    }
  });
});

describe("rest between sets (docs/escopo.md 4.6)", () => {
  it("is 2 min for the compound lifts the scope lists and 90 s for the isolation ones", () => {
    const compound = [
      "supino-halteres",
      "supino-maquina",
      "supino-inclinado-halteres",
      "remada-sentada-maquina",
      "remada-unilateral-halter",
      "puxada-frontal",
      "puxada-neutra",
      "leg-press-parcial",
      "elevacao-pelvica",
      "stiff-halteres",
      "supino-reto-barra",
      "desenvolvimento-halteres",
      "agachamento-livre",
      "leg-press",
    ];
    const isolation = [
      "rosca-alternada",
      "rosca-martelo",
      "rosca-maquina",
      "triceps-polia",
      "triceps-corda",
      "elevacao-lateral",
      "mesa-flexora",
      "flexora-sentada",
      "panturrilha-em-pe",
      "panturrilha-sentada",
      "cadeira-extensora",
    ];
    for (const slug of compound)
      expect(restSeconds(CATALOG_BY_SLUG.get(slug)?.isCompound ?? false), slug).toBe(120);
    for (const slug of isolation)
      expect(restSeconds(CATALOG_BY_SLUG.get(slug)?.isCompound ?? true), slug).toBe(90);
  });
});
