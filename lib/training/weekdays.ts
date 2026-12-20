import { TRAINING_DAYS, type TrainingDays } from "./types";

/** Day of the week, ISO style: 1 = Monday ... 7 = Sunday (the app's week runs Monday to Sunday). */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export const WEEKDAYS: readonly { value: Weekday; short: string; long: string }[] = [
  { value: 1, short: "Seg", long: "Segunda" },
  { value: 2, short: "Ter", long: "Terça" },
  { value: 3, short: "Qua", long: "Quarta" },
  { value: 4, short: "Qui", long: "Quinta" },
  { value: 5, short: "Sex", long: "Sexta" },
  { value: 6, short: "Sáb", long: "Sábado" },
  { value: 7, short: "Dom", long: "Domingo" },
];

/** Fewest and most training days the plan templates support (2 to 6). */
export const MIN_TRAINING_WEEKDAYS = TRAINING_DAYS[0];
export const MAX_TRAINING_WEEKDAYS = TRAINING_DAYS[TRAINING_DAYS.length - 1] as TrainingDays;

/** Weekday of a calendar date given as YYYY-MM-DD. */
export function weekdayOf(isoDate: string): Weekday {
  const [y, m, d] = isoDate.split("-").map(Number) as [number, number, number];
  const sunday0 = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return (sunday0 === 0 ? 7 : sunday0) as Weekday;
}

/** True when `isoDate` is one of the chosen training weekdays (the others are rest days). */
export function isTrainingDay(weekdays: readonly number[], isoDate: string): boolean {
  return weekdays.includes(weekdayOf(isoDate));
}

/** Sorted, without repeats: the form toggles days in any order. */
export function normalizeWeekdays(weekdays: readonly number[]): Weekday[] {
  return [...new Set(weekdays)].sort((a, b) => a - b) as Weekday[];
}

/**
 * Weekdays for a profile saved before the days could be chosen (only the count was stored),
 * starting on Monday. Chosen by the owner; editable in the profile.
 */
const DEFAULT_WEEKDAYS: Record<TrainingDays, Weekday[]> = {
  2: [1, 4],
  3: [1, 3, 5],
  4: [1, 2, 4, 5],
  5: [1, 2, 3, 4, 5],
  6: [1, 2, 3, 4, 5, 6],
};

export function defaultWeekdays(count: TrainingDays): Weekday[] {
  return [...DEFAULT_WEEKDAYS[count]];
}
