import type { Goal } from "@/lib/nutrition/constants";
import {
  GAIN_TOO_FAST_PCT,
  GAIN_TOO_SLOW_PCT,
  GAIN_WAIST_RISE_CM,
  KCAL_STEP_DOWN_RECOMPOSITION,
  KCAL_STEP_DOWN_SMALL,
  KCAL_STEP_UP,
  MIN_WEIGH_INS,
  RECOMP_FAST_LOSS_PCT,
  RECOMP_LOW_ADHERENCE_PCT,
  RECOMP_RISING_PCT,
  RECOMP_STUCK_WAIST_CM,
  STRENGTH_DECLINING_LIFTS,
  SWITCH_TO_GAIN_RATIO,
  SWITCH_TO_RECOMP_RATIO,
} from "./config";
import type { StrengthTrend } from "./strength";

export type WeekMetrics = {
  weighIns: number;
  /** Change of the weight (Sunday to Sunday) against the week before (null without that week). */
  weightChangePct: number | null;
  /** The same change one week earlier (needed for "two weeks in a row"). */
  previousWeightChangePct: number | null;
  waistCm: number | null;
  waistLastWeekCm: number | null;
  waistTwoWeeksAgoCm: number | null;
  mealAdherencePct: number;
  strength: StrengthTrend;
};

export type RuleKey =
  | "insufficient_data"
  | "awaiting_second_week"
  | "strength_declining"
  | "fast_loss"
  | "low_adherence"
  | "waist_stuck"
  | "weight_rising"
  | "gain_too_slow"
  | "gain_too_fast"
  | "waist_rising"
  | "none";

export type Decision = {
  rule: RuleKey;
  /** What the rule asked for, before the TMB floor. */
  requestedKcal: number;
  /** What will really change after the floor (0 when already at the floor). */
  deltaKcal: number;
  newKcal: number;
  atFloor: boolean;
};

type Input = { goal: Goal; currentKcal: number; restingKcal: number; metrics: WeekMetrics };

const NO_CHANGE = (currentKcal: number, rule: RuleKey): Decision => ({
  rule,
  requestedKcal: 0,
  deltaKcal: 0,
  newKcal: currentKcal,
  atFloor: false,
});

function withFloor(
  rule: RuleKey,
  requested: number,
  currentKcal: number,
  restingKcal: number,
): Decision {
  const raw = currentKcal + requested;
  // A cut never goes below the resting energy (docs/escopo.md 5.1), and never turns into a raise.
  const lowest = Math.min(currentKcal, Math.ceil(restingKcal));
  const newKcal = requested < 0 ? Math.max(raw, lowest) : raw;
  return {
    rule,
    requestedKcal: requested,
    deltaKcal: newKcal - currentKcal,
    newKcal,
    atFloor: requested < 0 && raw < lowest,
  };
}

const near = (a: number, b: number, limit: number) => Math.abs(a - b) <= limit + 1e-9;

type Pct = number | null;
const once = (now: Pct, test: (pct: number) => boolean) => now !== null && test(now);
/** Weight is measured once a week: a rule needs the same movement this week and the week before. */
const twice = (now: Pct, before: Pct, test: (pct: number) => boolean) =>
  now !== null && before !== null && test(now) && test(before);

/** Recomposition rules, in order; the first that applies wins (docs/escopo.md 6.3). */
function recomposition({ currentKcal, restingKcal, metrics: m }: Input): Decision {
  const { weightChangePct: now, previousWeightChangePct: before } = m;
  const fastLoss = (p: number) => p < -RECOMP_FAST_LOSS_PCT;
  const rising = (p: number) => p > RECOMP_RISING_PCT;
  const notFalling = (p: number) => p >= 0;
  let awaiting = false; // a weight rule fired this week but needs the next Sunday to confirm it

  if (m.strength.decliningTwoWeeks.length >= STRENGTH_DECLINING_LIFTS) {
    return withFloor("strength_declining", KCAL_STEP_UP, currentKcal, restingKcal);
  }
  if (twice(now, before, fastLoss)) {
    return withFloor("fast_loss", KCAL_STEP_UP, currentKcal, restingKcal);
  }
  awaiting ||= once(now, fastLoss);
  if (m.mealAdherencePct < RECOMP_LOW_ADHERENCE_PCT) return NO_CHANGE(currentKcal, "low_adherence");
  const waistStuck =
    m.waistCm !== null &&
    m.waistLastWeekCm !== null &&
    m.waistTwoWeeksAgoCm !== null &&
    near(m.waistCm, m.waistLastWeekCm, RECOMP_STUCK_WAIST_CM) &&
    near(m.waistCm, m.waistTwoWeeksAgoCm, RECOMP_STUCK_WAIST_CM);
  if (waistStuck && twice(now, before, notFalling)) {
    return withFloor("waist_stuck", -KCAL_STEP_DOWN_RECOMPOSITION, currentKcal, restingKcal);
  }
  if (twice(now, before, rising)) {
    return withFloor("weight_rising", -KCAL_STEP_DOWN_SMALL, currentKcal, restingKcal);
  }
  awaiting ||= once(now, rising);
  return NO_CHANGE(currentKcal, awaiting ? "awaiting_second_week" : "none");
}

/** Muscle gain rules, in order (docs/escopo.md 6.4). */
function muscleGain({ currentKcal, restingKcal, metrics: m }: Input): Decision {
  const { weightChangePct: now, previousWeightChangePct: before } = m;
  const tooSlow = (p: number) => p < GAIN_TOO_SLOW_PCT;
  const tooFast = (p: number) => p > GAIN_TOO_FAST_PCT;

  if (twice(now, before, tooSlow)) {
    return withFloor("gain_too_slow", KCAL_STEP_UP, currentKcal, restingKcal);
  }
  if (twice(now, before, tooFast)) {
    return withFloor("gain_too_fast", -KCAL_STEP_DOWN_SMALL, currentKcal, restingKcal);
  }
  if (
    m.waistCm !== null &&
    m.waistTwoWeeksAgoCm !== null &&
    m.waistCm - m.waistTwoWeeksAgoCm > GAIN_WAIST_RISE_CM
  ) {
    return withFloor("waist_rising", -KCAL_STEP_DOWN_SMALL, currentKcal, restingKcal);
  }
  return NO_CHANGE(currentKcal, once(now, tooFast) ? "awaiting_second_week" : "none");
}

/**
 * At most one calorie change per week. Without the Sunday weigh-in nothing is adjusted, and a
 * weight rule needs the same movement on two Sundays in a row: one weigh-in is noisy and would
 * move the calories for no reason (docs/escopo.md 6.2 and 6.3).
 */
export function decideAdjustment(input: Input): Decision {
  if (input.metrics.weighIns < MIN_WEIGH_INS)
    return NO_CHANGE(input.currentKcal, "insufficient_data");
  return input.goal === "recomposition" ? recomposition(input) : muscleGain(input);
}

/** Profile change suggestions from the waist-to-height ratio (docs/escopo.md 6.5). Always needs confirmation. */
export function suggestGoalChange(args: {
  goal: Goal;
  ratioNow: number | null;
  ratioLastWeek: number | null;
}): Goal | null {
  const { goal, ratioNow, ratioLastWeek } = args;
  if (goal === "recomposition") {
    const twoWeeks =
      ratioNow !== null &&
      ratioLastWeek !== null &&
      ratioNow <= SWITCH_TO_GAIN_RATIO &&
      ratioLastWeek <= SWITCH_TO_GAIN_RATIO;
    return twoWeeks ? "muscle_gain" : null;
  }
  return ratioNow !== null && ratioNow > SWITCH_TO_RECOMP_RATIO ? "recomposition" : null;
}
