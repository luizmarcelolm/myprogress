// Conventions of the weekly follow-up (docs/escopo.md 6 and 10.3). The steps of 100 and 150 kcal,
// the 2-week window and the 70% adherence cut are practical, conservative choices by trainers;
// they live here so they are easy to change.

/**
 * Weight and waist are measured once a week, on Sunday (docs/escopo.md 6.1), so the week has one
 * weigh-in. Without it nothing is adjusted: the report only warns.
 */
export const MIN_WEIGH_INS = 1;

export const KCAL_STEP_UP = 150;
export const KCAL_STEP_DOWN_RECOMPOSITION = 150;
export const KCAL_STEP_DOWN_SMALL = 100;

/**
 * Recomposition (docs/escopo.md 6.3). Percentages are changes of the weight between two Sundays.
 * A weight rule only fires when the same thing happened two Sundays in a row (a single weigh-in is
 * noisy), see lib/progress/adjust-rules.ts.
 */
export const RECOMP_FAST_LOSS_PCT = 0.5; // fell more than this -> +150 kcal
export const RECOMP_RISING_PCT = 0.25; // rose more than this -> -100 kcal
export const RECOMP_LOW_ADHERENCE_PCT = 70; // below this: do not cut calories
export const RECOMP_STUCK_WAIST_CM = 0.5; // waist moved this much or less, two weeks in a row
export const STRENGTH_DECLINING_LIFTS = 2; // this many lifts down two weeks in a row -> +150 kcal

/** Muscle gain (docs/escopo.md 6.4). */
export const GAIN_TOO_SLOW_PCT = 0.1; // below this for two weeks in a row -> +150 kcal
export const GAIN_TOO_FAST_PCT = 0.5; // above this -> -100 kcal
export const GAIN_WAIST_RISE_CM = 1; // waist up more than this in two weeks -> -100 kcal

/** Profile change suggestions (docs/escopo.md 6.5): waist-to-height ratio. */
export const SWITCH_TO_GAIN_RATIO = 0.5; // at or below, two weeks in a row, while in recomposition
export const SWITCH_TO_RECOMP_RATIO = 0.53; // above, while in muscle gain

/**
 * Meals of a day (breakfast, lunch, snack, dinner). Meals are only shown and marked on training
 * days, so the meals expected in a week are 4 x the training days (Monday to Friday = 20).
 */
export const MEALS_PER_DAY = 4;
