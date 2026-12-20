import type { Goal } from "@/lib/nutrition/constants";
import { formatNumber } from "@/lib/format";
import { MEALS_PER_DAY } from "./config";
import { decideAdjustment, suggestGoalChange, type Decision } from "./adjust-rules";
import { strengthTrend, type StrengthTrend } from "./strength";
import { waistHeightRatio } from "./waist-height";

export type WeekData = {
  /** Monday of the week (YYYY-MM-DD). */
  weekStart: string;
  /** The weight of the week: the Sunday weigh-in (one value), empty when there is none. */
  weighIns: number[];
  /** The last waist measurement of the week. */
  waistCm: number | null;
  /** Best estimated strength of the week per main lift. */
  strength: Record<string, number>;
};

export type ReportInput = {
  goal: Goal;
  heightCm: number;
  currentKcal: number;
  restingKcal: number;
  /** [two weeks ago, last week, the week being reported]. */
  weeks: readonly [WeekData, WeekData, WeekData];
  mealsDone: number;
  workoutsDone: number;
  /** Training days of the week; meals are only expected on these days. */
  workoutsPlanned: number;
};

export type WeeklyReport = {
  weekStart: string;
  weighIns: number;
  avgWeightKg: number | null;
  weightChangeKg: number | null;
  weightChangePct: number | null;
  waistCm: number | null;
  waistChangeCm: number | null;
  waistChangeTwoWeeksCm: number | null;
  strength: StrengthTrend;
  mealAdherencePct: number;
  workoutsDone: number;
  workoutsPlanned: number;
  decision: Decision;
  goalSuggestion: Goal | null;
};

const mean = (values: readonly number[]): number | null =>
  values.length === 0 ? null : values.reduce((sum, v) => sum + v, 0) / values.length;

const change = (now: number | null, before: number | null) =>
  now === null || before === null ? null : now - before;
const pct = (now: number | null, before: number | null) =>
  now === null || before === null || before === 0 ? null : ((now - before) / before) * 100;

/** Weekly follow-up (docs/escopo.md 6.2 to 6.5): weight and waist changes, strength, adherence, one adjustment. */
export function buildReport(input: ReportInput): WeeklyReport {
  const [twoAgo, last, now] = input.weeks;
  const avgNow = mean(now.weighIns);
  const avgLast = mean(last.weighIns);
  const avgTwoAgo = mean(twoAgo.weighIns);
  const weightChangePct = pct(avgNow, avgLast);
  const mealsPlanned = MEALS_PER_DAY * Math.max(input.workoutsPlanned, 1);
  const mealAdherencePct = Math.min(100, Math.round((input.mealsDone / mealsPlanned) * 100));
  const trend = strengthTrend([twoAgo.strength, last.strength, now.strength]);

  const decision = decideAdjustment({
    goal: input.goal,
    currentKcal: input.currentKcal,
    restingKcal: input.restingKcal,
    metrics: {
      weighIns: now.weighIns.length,
      weightChangePct,
      previousWeightChangePct: pct(avgLast, avgTwoAgo),
      waistCm: now.waistCm,
      waistLastWeekCm: last.waistCm,
      waistTwoWeeksAgoCm: twoAgo.waistCm,
      mealAdherencePct,
      strength: trend,
    },
  });

  const ratio = (waist: number | null) =>
    waist === null ? null : waistHeightRatio(waist, input.heightCm);
  return {
    weekStart: now.weekStart,
    weighIns: now.weighIns.length,
    avgWeightKg: avgNow,
    weightChangeKg: change(avgNow, avgLast),
    weightChangePct,
    waistCm: now.waistCm,
    waistChangeCm: change(now.waistCm, last.waistCm),
    waistChangeTwoWeeksCm: change(now.waistCm, twoAgo.waistCm),
    strength: trend,
    mealAdherencePct,
    workoutsDone: input.workoutsDone,
    workoutsPlanned: input.workoutsPlanned,
    decision,
    goalSuggestion: suggestGoalChange({
      goal: input.goal,
      ratioNow: ratio(now.waistCm),
      ratioLastWeek: ratio(last.waistCm),
    }),
  };
}

const signed = (value: number, digits: number) => {
  const text = formatNumber(Math.abs(value), digits);
  return value < 0 ? `−${text}` : value > 0 ? `+${text}` : text;
};

const list = (items: readonly string[]): string =>
  items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} e ${items.at(-1)}`;

/** What to do with the workout, from the strength only; null when there is nothing to compare yet. */
function exerciseLine({ strength, decision }: WeeklyReport): string | null {
  const { up, same, down, decliningTwoWeeks } = strength;
  if (up.length + same.length + down.length === 0) return null;
  if (decliningTwoWeeks.length === 0) return "Exercícios: continue com o mesmo treino.";
  return decision.deltaKcal !== 0
    ? "Exercícios: sua força caiu. Mantenha o treino e veja o ajuste da dieta."
    : "Exercícios: sua força caiu. Mantenha o mesmo treino.";
}

/**
 * The report in at most five fixed-template lines, no AI (docs/escopo.md 6.6).
 * `names` turns a lift slug into a name; `changes` are the menu changes that follow the adjustment.
 */
export function reportLines(
  report: WeeklyReport,
  names: (slug: string) => string,
  changes: readonly string[] = [],
): string[] {
  const { avgWeightKg, weightChangeKg, weightChangePct } = report;
  const weight =
    avgWeightKg === null
      ? "Peso: sem pesagem."
      : weightChangeKg === null || weightChangePct === null
        ? `Peso: ${formatNumber(avgWeightKg)} kg (primeira semana com dados).`
        : `Peso: ${formatNumber(avgWeightKg)} kg (${signed(weightChangeKg, 1)} kg, ${signed(weightChangePct, 1)}%).`;
  const waist =
    report.waistCm === null
      ? "Cintura: não medida."
      : report.waistChangeCm === null
        ? `Cintura: ${formatNumber(report.waistCm)} cm.`
        : `Cintura: ${formatNumber(report.waistCm)} cm (${signed(report.waistChangeCm, 1)} cm).`;

  const { up, same, down, decliningTwoWeeks } = report.strength;
  const declining = decliningTwoWeeks.length;
  const strength =
    declining > 0
      ? `Força: ${declining} ${declining === 1 ? "exercício caiu" : "exercícios caíram"} pela 2ª semana.`
      : up.length > 0
        ? `Força: ${list(up.slice(0, 3).map(names))}${up.length > 3 ? ` e mais ${up.length - 3}` : ""} ${up.length === 1 ? "subiu" : "subiram"}.`
        : down.length > 0
          ? `Força: ${down.length} ${down.length === 1 ? "exercício caiu" : "exercícios caíram"}.`
          : same.length > 0
            ? "Força: estável."
            : "Força: sem treinos para comparar.";

  const adherence = `Adesão: ${report.mealAdherencePct}% das refeições, ${report.workoutsDone} de ${report.workoutsPlanned} treinos.`;

  const { decision } = report;
  let adjustment: string;
  if (decision.rule === "insufficient_data") {
    adjustment = "Sem pesagem de domingo nesta semana. Nenhum ajuste desta vez.";
  } else if (decision.rule === "awaiting_second_week") {
    adjustment =
      "Ajuste: nenhum por enquanto. O peso saiu do esperado só nesta semana; o ajuste só vem se repetir no próximo domingo.";
  } else if (decision.rule === "low_adherence") {
    adjustment = "Ajuste: nenhum. O foco desta semana é seguir o plano.";
  } else if (decision.requestedKcal !== 0 && decision.deltaKcal === 0) {
    adjustment = "Ajuste: nenhum. Você já está no mínimo de calorias (a taxa metabólica basal).";
  } else if (decision.deltaKcal !== 0) {
    const detail = changes.length > 0 ? ` (${changes.join(", ")})` : "";
    adjustment = `Ajuste: ${signed(decision.deltaKcal, 0)} kcal${detail}.`;
  } else if (weightChangePct === null) {
    adjustment = "Ajuste: nenhum. Primeira semana com dados: ainda não dá para comparar.";
  } else {
    adjustment = "Ajuste: nenhum. Continue assim.";
  }
  const exercises = exerciseLine(report);
  return [
    `${weight} ${waist}`,
    strength,
    adherence,
    adjustment,
    ...(exercises === null ? [] : [exercises]),
  ];
}
