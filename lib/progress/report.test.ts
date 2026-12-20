import { describe, expect, it } from "vitest";
import { buildReport, reportLines, type ReportInput, type WeekData } from "./report";

const week = (
  weekStart: string,
  weighIns: number[],
  waistCm: number | null,
  strength: Record<string, number> = {},
): WeekData => ({
  weekStart,
  weighIns,
  waistCm,
  strength,
});
const names = (slug: string) =>
  ({
    "supino-halteres": "Supino com halteres",
    "remada-sentada-maquina": "Remada sentada na máquina",
    "puxada-frontal": "Puxada frontal",
    "leg-press-parcial": "Leg press",
  })[slug] ?? slug;

const input = (overrides: Partial<ReportInput> = {}): ReportInput => ({
  goal: "recomposition",
  heightCm: 165,
  currentKcal: 2060,
  restingKcal: 1476,
  weeks: [
    week("2026-02-16", [66], 92, { "supino-halteres": 26 }),
    week("2026-02-23", [65.7], 91, {
      "supino-halteres": 27,
      "remada-sentada-maquina": 40,
    }),
    week("2026-03-02", [65.4], 90, {
      "supino-halteres": 28,
      "remada-sentada-maquina": 41,
    }),
  ],
  mealsDone: 17,
  workoutsDone: 5,
  workoutsPlanned: 5,
  ...overrides,
});

describe("weekly report numbers (docs/escopo.md 6.2)", () => {
  it("Sunday weight, change in kg and %, waist changes against 1 and 2 weeks before", () => {
    const report = buildReport(input());
    expect(report.avgWeightKg).toBeCloseTo(65.4, 6);
    expect(report.weightChangeKg).toBeCloseTo(-0.3, 6);
    expect(report.weightChangePct).toBeCloseTo(-0.4566, 3);
    expect(report.waistChangeCm).toBe(-1);
    expect(report.waistChangeTwoWeeksCm).toBe(-2);
    expect(report.mealAdherencePct).toBe(85); // 17 of 4 meals x 5 training days
    expect(report.strength.up).toEqual(["supino-halteres", "remada-sentada-maquina"]);
    expect(report.decision.rule).toBe("none");
    expect(report.goalSuggestion).toBeNull();
  });

  it("first week with data: no comparison, no adjustment", () => {
    const report = buildReport(
      input({
        weeks: [week("a", [], null), week("b", [], null), week("2026-03-02", [66], 90)],
      }),
    );
    expect(report.weightChangePct).toBeNull();
    expect(report.decision.rule).toBe("none");
    expect(reportLines(report, names)[0]).toBe(
      "Peso: 66 kg (primeira semana com dados). Cintura: 90 cm.",
    );
  });

  it("suggests the profile change from the waist/height ratio", () => {
    const report = buildReport(
      input({
        weeks: [week("a", [65], 83), week("b", [65], 82), week("2026-03-02", [65], 81)],
      }),
    );
    expect(report.goalSuggestion).toBe("muscle_gain");
  });
});

describe("report text (docs/escopo.md 6.6)", () => {
  it("a good week, in five lines", () => {
    const lines = reportLines(buildReport(input()), names);
    expect(lines).toEqual([
      "Peso: 65,4 kg (−0,3 kg, −0,5%). Cintura: 90 cm (−1 cm).",
      "Força: Supino com halteres e Remada sentada na máquina subiram.",
      "Adesão: 85% das refeições, 5 de 5 treinos.",
      "Ajuste: nenhum. Continue assim.",
      "Exercícios: continue com o mesmo treino.",
    ]);
  });

  it("strength falling without a calorie change does not point to a diet adjustment", () => {
    const report = buildReport(
      input({
        weeks: [
          week("a", [66], 92, { "supino-halteres": 30 }),
          week("b", [65.9], 91, { "supino-halteres": 28 }),
          week("2026-03-02", [65.8], 90, { "supino-halteres": 26 }),
        ],
      }),
    );
    expect(report.decision.deltaKcal).toBe(0);
    expect(reportLines(report, names)[4]).toBe(
      "Exercícios: sua força caiu. Mantenha o mesmo treino.",
    );
  });

  it("one week down is not a trend yet: continue with the same workout", () => {
    const report = buildReport(
      input({
        weeks: [
          week("a", [66], 92, { "supino-halteres": 28 }),
          week("b", [65.9], 91, { "supino-halteres": 28 }),
          week("2026-03-02", [65.8], 90, { "supino-halteres": 26 }),
        ],
      }),
    );
    expect(reportLines(report, names)[4]).toBe("Exercícios: continue com o mesmo treino.");
  });

  it("no workouts to compare: says nothing about the exercises", () => {
    const report = buildReport(
      input({ weeks: [week("a", [], null), week("b", [], null), week("2026-03-02", [66], 90)] }),
    );
    expect(reportLines(report, names)).toHaveLength(4);
  });

  it("strength falling: names the count and the adjustment with the menu changes", () => {
    const report = buildReport(
      input({
        weeks: [
          week("a", [66], 91, {
            "supino-halteres": 30,
            "puxada-frontal": 40,
            "leg-press-parcial": 90,
          }),
          week("b", [66], 91, {
            "supino-halteres": 28,
            "puxada-frontal": 38,
            "leg-press-parcial": 85,
          }),
          week("2026-03-02", [66], 91, {
            "supino-halteres": 26,
            "puxada-frontal": 36,
            "leg-press-parcial": 80,
          }),
        ],
      }),
    );
    expect(report.decision).toMatchObject({ rule: "strength_declining", deltaKcal: 150 });
    const lines = reportLines(report, names, [
      "+1 ovo no café da manhã",
      "+2 colheres de sopa de arroz no almoço",
    ]);
    expect(lines[1]).toBe("Força: 3 exercícios caíram pela 2ª semana.");
    expect(lines[3]).toBe(
      "Ajuste: +150 kcal (+1 ovo no café da manhã, +2 colheres de sopa de arroz no almoço).",
    );
    expect(lines[4]).toBe(
      "Exercícios: sua força caiu. Mantenha o treino e veja o ajuste da dieta.",
    );
  });

  it("no Sunday weigh-in: warns and adjusts nothing", () => {
    const report = buildReport(
      input({
        weeks: [week("a", [66], 91), week("b", [65], 91), week("2026-03-02", [], 91)],
      }),
    );
    expect(report.decision.rule).toBe("insufficient_data");
    expect(reportLines(report, names)[0]).toContain("Peso: sem pesagem.");
    expect(reportLines(report, names)[3]).toBe(
      "Sem pesagem de domingo nesta semana. Nenhum ajuste desta vez.",
    );
  });

  it("a fast loss seen on one Sunday only waits for the next one, and says so", () => {
    const report = buildReport(
      input({
        weeks: [week("a", [66], 91), week("b", [66], 91), week("2026-03-02", [65.2], 91)], // -1.2%
      }),
    );
    expect(report.decision).toMatchObject({ rule: "awaiting_second_week", deltaKcal: 0 });
    expect(reportLines(report, names)[3]).toBe(
      "Ajuste: nenhum por enquanto. O peso saiu do esperado só nesta semana; o ajuste só vem se repetir no próximo domingo.",
    );
  });

  it("a fast loss on two Sundays in a row raises the calories (+150 kcal)", () => {
    const report = buildReport(
      input({
        weeks: [week("a", [66], 91), week("b", [65.4], 91), week("2026-03-02", [64.8], 91)],
      }),
    );
    expect(report.decision).toMatchObject({ rule: "fast_loss", deltaKcal: 150 });
  });

  it("meals are expected only on training days: 4 per training day", () => {
    expect(buildReport(input({ mealsDone: 20, workoutsPlanned: 5 })).mealAdherencePct).toBe(100);
    expect(buildReport(input({ mealsDone: 9, workoutsPlanned: 3 })).mealAdherencePct).toBe(75);
  });

  it("low adherence: the focus is following the plan", () => {
    const report = buildReport(input({ mealsDone: 12 }));
    expect(report.mealAdherencePct).toBe(60);
    expect(reportLines(report, names)[3]).toBe(
      "Ajuste: nenhum. O foco desta semana é seguir o plano.",
    );
  });

  it("already at the TMB floor", () => {
    const report = buildReport(
      input({
        currentKcal: 1476,
        weeks: [week("a", [63.7], 92), week("b", [64], 91), week("2026-03-02", [64.4], 90)],
      }),
    );
    expect(report.decision.rule).toBe("weight_rising");
    expect(reportLines(report, names)[3]).toBe(
      "Ajuste: nenhum. Você já está no mínimo de calorias (a taxa metabólica basal).",
    );
  });

  it("never more than 5 lines", () => {
    expect(reportLines(buildReport(input()), names).length).toBeLessThanOrEqual(5);
  });
});
