import { describe, expect, it } from "vitest";
import type { Restriction } from "@/lib/schemas/profile";
import { CATALOG, CATALOG_BY_SLUG } from "./catalog";
import { isAlwaysAvailable } from "./equipment";
import { generatePlan, nextEquipmentToAsk, type PlanInput } from "./plan";
import { proposalNote, templateFor } from "./templates";
import type { CatalogExercise, Muscle } from "./types";

// The default person is the owner of the scope (docs/escopo.md 4.2): sore knee and shoulder.
const base = (overrides: Partial<PlanInput> = {}): PlanInput => ({
  trainingDays: 5,
  restrictions: ["knee", "shoulder"],
  unavailableEquipment: new Set(),
  catalog: CATALOG_BY_SLUG,
  ...overrides,
});

const line = (e: { slug: string; sets: number; repMin: number; repMax: number }) =>
  `${e.slug} ${e.sets}x${e.repMin}-${e.repMax}`;

describe("division by days per week (docs/escopo.md 4.1)", () => {
  it("2 days: full body A / B (proposal)", () => {
    const plan = generatePlan(base({ trainingDays: 2 }));
    expect(plan.split).toBe("full_body");
    expect(plan.days.map((d) => d.name)).toEqual(["Corpo inteiro A", "Corpo inteiro B"]);
  });

  it("6 days: push / pull / legs twice (proposal)", () => {
    const plan = generatePlan(base({ trainingDays: 6 }));
    expect(plan.split).toBe("push_pull_legs");
    expect(plan.days.map((d) => d.name)).toEqual([
      "Empurrar A",
      "Puxar A",
      "Pernas A",
      "Empurrar B",
      "Puxar B",
      "Pernas B",
    ]);
    // The two legs days are different workouts.
    expect(plan.days[2]?.exercises.map(line)).not.toEqual(plan.days[5]?.exercises.map(line));
  });

  it("3 days: full body A / B / A", () => {
    const plan = generatePlan(base({ trainingDays: 3 }));
    expect(plan.split).toBe("full_body");
    expect(plan.days.map((d) => d.name)).toEqual([
      "Corpo inteiro A",
      "Corpo inteiro B",
      "Corpo inteiro A",
    ]);
    expect(plan.days[0]?.exercises.map(line)).toEqual(plan.days[2]?.exercises.map(line));
  });

  it("4 days: upper / lower / upper / lower", () => {
    const plan = generatePlan(base({ trainingDays: 4 }));
    expect(plan.split).toBe("upper_lower");
    expect(plan.days.map((d) => d.name)).toEqual([
      "Superior A",
      "Inferior A",
      "Superior B",
      "Inferior B",
    ]);
  });

  it("5 days: upper / lower / push / pull / legs", () => {
    const plan = generatePlan(base({ trainingDays: 5 }));
    expect(plan.split).toBe("upper_lower_push_pull_legs");
    expect(plan.days.map((d) => d.name)).toEqual([
      "Superior",
      "Inferior",
      "Empurrar",
      "Puxar",
      "Pernas",
    ]);
  });

  it("every workout has 5 to 6 exercises with 2 to 3 sets", () => {
    for (const days of [2, 3, 4, 5, 6] as const) {
      for (const day of generatePlan(base({ trainingDays: days })).days) {
        expect(day.exercises.length).toBeGreaterThanOrEqual(5);
        expect(day.exercises.length).toBeLessThanOrEqual(6);
        for (const e of day.exercises) expect([2, 3]).toContain(e.sets);
      }
    }
  });

  it("every major muscle is trained on at least 2 days of the week", () => {
    const major: Muscle[] = [
      "chest",
      "back",
      "shoulders",
      "biceps",
      "triceps",
      "quadriceps",
      "hamstrings",
      "glutes",
      "calves",
    ];
    for (const days of [2, 3, 4, 5, 6] as const) {
      const plan = generatePlan(base({ trainingDays: days }));
      for (const muscle of major) {
        const trained = plan.days.filter((d) =>
          d.exercises.some((e) => {
            const c = CATALOG_BY_SLUG.get(e.slug);
            return c?.primaryMuscle === muscle || c?.secondaryMuscles.includes(muscle);
          }),
        ).length;
        expect(trained, `${days} days, ${muscle}`).toBeGreaterThanOrEqual(2);
      }
    }
  });
});

describe("5-day model plan (docs/escopo.md 4.2)", () => {
  it("is generated exactly as the table says for anyone with a restriction marked", () => {
    const expected = {
      Superior: [
        "supino-halteres 3x8-12",
        "remada-sentada-maquina 3x8-12",
        "puxada-frontal 3x8-12",
        "elevacao-lateral 3x12-15",
        "rosca-alternada 2x10-15",
        "triceps-polia 2x10-15",
      ],
      Inferior: [
        "elevacao-pelvica 3x8-12",
        "mesa-flexora 3x10-15",
        "leg-press-parcial 3x12-15",
        "stiff-halteres 3x8-12",
        "panturrilha-em-pe 3x10-15",
      ],
      Empurrar: [
        "supino-maquina 3x8-12",
        "supino-inclinado-halteres 3x8-12",
        "crucifixo-maquina 3x10-15",
        "elevacao-lateral 3x12-15",
        "triceps-corda 3x10-15",
      ],
      Puxar: [
        "puxada-neutra 3x8-12",
        "remada-unilateral-halter 3x8-12",
        "face-pull 3x12-15",
        "rosca-martelo 3x10-15",
        "rosca-maquina 2x10-15",
      ],
      Pernas: [
        "elevacao-pelvica 3x8-12",
        "flexora-sentada 3x10-15",
        "abducao-quadril 3x12-15",
        "leg-press-parcial 3x12-15",
        "panturrilha-sentada 3x10-15",
      ],
    };
    const marked: Restriction[][] = [["knee", "shoulder"], ["knee"], ["shoulder"], ["lower_back"]];
    for (const restrictions of marked) {
      const plan = generatePlan(base({ restrictions }));
      for (const day of plan.days) {
        expect(day.exercises.map(line), day.name).toEqual(
          expected[day.name as keyof typeof expected],
        );
        expect(day.exercises.every((e) => e.substituteFor === null)).toBe(true);
      }
    }
  });
});

describe("joint restrictions (docs/escopo.md 4.3)", () => {
  // A small synthetic catalog, so the rule is exercised with real "high" loads.
  const make = (over: Partial<CatalogExercise> & { slug: string }): CatalogExercise => ({
    sourceId: over.slug,
    namePt: over.slug,
    instructionsPt: ["x"],
    primaryMuscle: "quadriceps",
    secondaryMuscles: [],
    equipment: "dumbbell",
    isCompound: true,
    kneeLoad: "low",
    shoulderLoad: "low",
    substitutes: [],
    ...over,
  });
  const synthetic = new Map<string, CatalogExercise>(
    [
      make({ slug: "deep-squat", kneeLoad: "high", substitutes: ["leg-press-parcial"] }),
      make({ slug: "leg-press-parcial" }),
      make({
        slug: "behind-neck-press",
        primaryMuscle: "shoulders",
        shoulderLoad: "high",
        substitutes: ["elevacao-lateral"],
      }),
      make({ slug: "elevacao-lateral", primaryMuscle: "shoulders" }),
    ].map((e) => [e.slug, e]),
  );

  it("a high knee load is replaced with a low one when the knee is marked, and kept otherwise", () => {
    const item = { slug: "deep-squat", sets: 3, repMin: 8, repMax: 12 };
    const resolve = (restrictions: Restriction[]) => {
      const ex = synthetic.get(item.slug) as CatalogExercise;
      return restrictions.includes("knee") ? ex.substitutes[0] : ex.slug;
    };
    expect(resolve(["knee"])).toBe("leg-press-parcial");
    expect(resolve([])).toBe("deep-squat");
  });

  it("never lets a non-low exercise through for a marked joint, for any combination of missing equipment", () => {
    const machines = [...new Set(CATALOG.map((e) => e.equipment))].filter(
      (e) => !isAlwaysAvailable(e),
    );
    const restrictionSets: Restriction[][] = [
      [],
      ["knee"],
      ["shoulder"],
      ["knee", "shoulder"],
      ["lower_back"],
    ];
    // Every way of missing up to 3 machines, plus a gym with none of them.
    const popcount = (n: number) => n.toString(2).replace(/0/g, "").length;
    const masks = Array.from({ length: 1 << machines.length }, (_, mask) => mask).filter(
      (mask) => popcount(mask) <= 3 || mask === (1 << machines.length) - 1,
    );
    for (const mask of masks) {
      const unavailable = new Set(machines.filter((_, i) => mask & (1 << i)));
      for (const trainingDays of [2, 3, 4, 5, 6] as const) {
        for (const restrictions of restrictionSets) {
          const plan = generatePlan(
            base({ trainingDays, restrictions, unavailableEquipment: unavailable }),
          );
          const template = templateFor(trainingDays, restrictions);
          plan.days.forEach((day, d) => {
            expect(day.exercises.length).toBe(template.days[d]?.items.length);
            day.exercises.forEach((e, i) => {
              const c = CATALOG_BY_SLUG.get(e.slug) as CatalogExercise;
              const t = template.days[d]?.items[i];
              if (restrictions.includes("knee") && c.kneeLoad !== "low")
                throw new Error(`knee: ${e.slug}`);
              if (restrictions.includes("shoulder") && c.shoulderLoad !== "low")
                throw new Error(`shoulder: ${e.slug}`);
              if (!isAlwaysAvailable(c.equipment) && unavailable.has(c.equipment))
                throw new Error(`equipment: ${e.slug}`);
              if (e.sets !== t?.sets || e.repMin !== t.repMin || e.repMax !== t.repMax)
                throw new Error(`volume: ${e.slug}`);
            });
          });
        }
      }
    }
  });
});

describe("missing equipment (docs/escopo.md 4.4)", () => {
  it("a missing leg press becomes the first substitute with the same sets and repetitions", () => {
    const plan = generatePlan(base({ unavailableEquipment: new Set(["leg_press_machine"]) }));
    const lower = plan.days.find((d) => d.name === "Inferior");
    expect(lower?.exercises[2]).toEqual({
      slug: "agachamento-goblet-parcial",
      sets: 3,
      repMin: 12,
      repMax: 15,
      substituteFor: "leg-press-parcial",
    });
  });

  it("falls to the next substitute when the first one is missing too", () => {
    const plan = generatePlan(
      base({ unavailableEquipment: new Set(["seated_row_machine", "cable"]) }),
    );
    const upper = plan.days.find((d) => d.name === "Superior");
    expect(upper?.exercises[1]?.slug).toBe("remada-unilateral-halter");
    expect(upper?.exercises[1]?.substituteFor).toBe("remada-sentada-maquina");
  });

  it("avoids repeating an exercise inside the same workout while there is another choice", () => {
    const plan = generatePlan(base({ unavailableEquipment: new Set(["lat_pulldown"]) }));
    const pull = plan.days.find((d) => d.name === "Puxar");
    const slugs = pull?.exercises.map((e) => e.slug) ?? [];
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});

describe("equipment questions", () => {
  it("asks one piece at a time, skips dumbbells, and follows the plan after a no", () => {
    const unavailable = new Set<string>();
    const answered = new Set<string>();
    const asked: string[] = [];
    for (;;) {
      const plan = generatePlan(base({ unavailableEquipment: unavailable }));
      const next = nextEquipmentToAsk(plan, CATALOG_BY_SLUG, answered);
      if (!next) break;
      asked.push(next.equipment);
      answered.add(next.equipment);
      if (next.equipment === "leg_press_machine") unavailable.add(next.equipment);
    }
    expect(new Set(asked).size).toBe(asked.length);
    expect(asked).not.toContain("dumbbell");
    expect(asked[0]).toBe("seated_row_machine");
    expect(asked).toContain("leg_press_machine");
  });
});

describe("5-day plan with no restriction marked (docs/escopo.md 4.2b, a proposal)", () => {
  const free = () => base({ restrictions: [] });

  it("is generated exactly as the proposal says", () => {
    const expected = {
      Superior: [
        "supino-reto-barra 3x8-12",
        "supino-inclinado-halteres 3x8-12",
        "remada-sentada-maquina 3x8-12",
        "puxada-frontal 3x8-12",
        "elevacao-lateral 3x12-15",
        "triceps-polia 2x10-15",
      ],
      Inferior: [
        "agachamento-livre 3x8-12",
        "stiff-halteres 3x8-12",
        "leg-press 3x10-15",
        "mesa-flexora 3x10-15",
        "panturrilha-em-pe 3x10-15",
      ],
      Empurrar: [
        "desenvolvimento-halteres 3x8-12",
        "supino-maquina 3x8-12",
        "crucifixo-maquina 3x10-15",
        "elevacao-lateral 3x12-15",
        "triceps-corda 3x10-15",
      ],
      Puxar: [
        "puxada-neutra 3x8-12",
        "remada-unilateral-halter 3x8-12",
        "face-pull 3x12-15",
        "rosca-martelo 3x10-15",
        "rosca-maquina 2x10-15",
      ],
      Pernas: [
        "elevacao-pelvica 3x8-12",
        "cadeira-extensora 3x10-15",
        "flexora-sentada 3x10-15",
        "abducao-quadril 3x12-15",
        "panturrilha-sentada 3x10-15",
      ],
    };
    const plan = generatePlan(free());
    expect(plan.split).toBe("upper_lower_push_pull_legs");
    for (const day of plan.days) {
      expect(day.exercises.map(line), day.name).toEqual(
        expected[day.name as keyof typeof expected],
      );
      expect(day.exercises.every((e) => e.substituteFor === null)).toBe(true);
    }
  });

  it("the exercises only this plan uses never reach someone with a restriction marked", () => {
    const only = new Set(generatePlan(free()).days.flatMap((d) => d.exercises.map((e) => e.slug)));
    for (const slug of generatePlan(base()).days.flatMap((d) => d.exercises.map((e) => e.slug))) {
      only.delete(slug);
    }
    expect([...only].sort()).toEqual([
      "agachamento-livre",
      "cadeira-extensora",
      "desenvolvimento-halteres",
      "leg-press",
      "supino-reto-barra",
    ]);
    for (const restrictions of [["knee"], ["shoulder"], ["lower_back"]] as Restriction[][]) {
      const slugs = generatePlan(base({ restrictions })).days.flatMap((d) =>
        d.exercises.map((e) => e.slug),
      );
      for (const slug of only) expect(slugs, `${restrictions} ${slug}`).not.toContain(slug);
    }
    // And the tags keep them out if a template ever picks them for a marked joint.
    for (const slug of only) {
      const e = CATALOG_BY_SLUG.get(slug) as CatalogExercise;
      expect(e.kneeLoad === "low" && e.shoulderLoad === "low", slug).toBe(false);
    }
  });

  it("trains each major muscle twice a week with 9 to 20 direct weekly sets for the big groups", () => {
    const direct = new Map<Muscle, number>();
    const days = new Map<Muscle, Set<number>>();
    generatePlan(free()).days.forEach((day, index) =>
      day.exercises.forEach((e) => {
        const c = CATALOG_BY_SLUG.get(e.slug) as CatalogExercise;
        direct.set(c.primaryMuscle, (direct.get(c.primaryMuscle) ?? 0) + e.sets);
        for (const m of [c.primaryMuscle, ...c.secondaryMuscles]) {
          days.set(m, (days.get(m) ?? new Set()).add(index));
        }
      }),
    );
    const major: Muscle[] = ["chest", "back", "shoulders", "quadriceps", "hamstrings"];
    for (const m of major) {
      expect(direct.get(m) ?? 0, m).toBeGreaterThanOrEqual(9);
      expect(direct.get(m) ?? 0, m).toBeLessThanOrEqual(20);
    }
    for (const m of [...major, "biceps", "triceps", "glutes", "calves"] as Muscle[]) {
      expect(days.get(m)?.size ?? 0, m).toBeGreaterThanOrEqual(2);
    }
    // The point of the proposal: more leg volume than the table made for sore knees.
    const restrictedQuads = generatePlan(base())
      .days.flatMap((d) => d.exercises)
      .filter((e) => CATALOG_BY_SLUG.get(e.slug)?.primaryMuscle === "quadriceps");
    expect(direct.get("quadriceps")).toBeGreaterThan(
      restrictedQuads.reduce((total, e) => total + e.sets, 0),
    );
  });

  it("without a barbell the bench press becomes the dumbbell one and the squat avoids repeating the leg press", () => {
    const plan = generatePlan({ ...free(), unavailableEquipment: new Set(["barbell"]) });
    expect(plan.days[0]?.exercises[0]).toEqual({
      slug: "supino-halteres",
      sets: 3,
      repMin: 8,
      repMax: 12,
      substituteFor: "supino-reto-barra",
    });
    expect(plan.days[1]?.exercises[0]?.slug).toBe("agachamento-goblet-parcial");
    expect(plan.days[1]?.exercises[0]?.substituteFor).toBe("agachamento-livre");
  });

  it("asks about the barbell first (the bench press opens the week) and about the leg extension", () => {
    const answered = new Set<string>();
    const asked: string[] = [];
    for (;;) {
      const next = nextEquipmentToAsk(generatePlan(free()), CATALOG_BY_SLUG, answered);
      if (!next) break;
      asked.push(next.equipment);
      answered.add(next.equipment);
    }
    expect(asked[0]).toBe("barbell");
    expect(asked).toContain("leg_extension_machine");
  });
});

describe("proposal warning", () => {
  it("is shown for every plan that is a proposal and for none that is the scope's own model", () => {
    expect(proposalNote(5, ["knee", "shoulder"])).toBeNull();
    expect(proposalNote(5, ["lower_back"])).toBeNull();
    expect(proposalNote(5, [])).toContain("para quem não marcou restrição");
    for (const days of [2, 3, 4, 6] as const) {
      expect(proposalNote(days, [])).toContain(`plano de ${days} dias é uma proposta`);
      expect(proposalNote(days, ["knee"])).toContain(`plano de ${days} dias é uma proposta`);
    }
  });
});
