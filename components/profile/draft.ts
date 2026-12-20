import type { Goal, Sex } from "@/lib/nutrition/constants";
import { parseDecimal } from "@/lib/profile/decimal";
import {
  bodySchema,
  profileInputSchema,
  restrictionsSchema,
  routineSchema,
  type ProfileInput,
  type Restriction,
} from "@/lib/schemas/profile";

/** What the form holds while typing: numbers stay as text so "65," is allowed mid-typing. */
export type Draft = {
  sex: Sex | null;
  birthDate: string;
  heightCm: string;
  weightKg: string;
  waistCm: string;
  activityFactor: number | null;
  restrictions: Restriction[];
  /** Training weekdays, 1 = Monday ... 7 = Sunday. The unmarked days are rest days. */
  trainingWeekdays: number[];
  minutesPerSession: number;
  goal: Goal | null;
};

export type StepId = "body" | "restrictions" | "routine";

export const emptyDraft: Draft = {
  sex: null,
  birthDate: "",
  heightCm: "",
  weightKg: "",
  waistCm: "",
  activityFactor: null,
  restrictions: [],
  trainingWeekdays: [],
  minutesPerSession: 60,
  goal: null,
};

const toText = (n: number) => String(n).replace(".", ",");

export function draftFromInput(input: ProfileInput): Draft {
  return {
    sex: input.sex,
    birthDate: input.birthDate,
    heightCm: toText(input.heightCm),
    weightKg: toText(input.weightKg),
    waistCm: toText(input.waistCm),
    activityFactor: input.activityFactor,
    restrictions: input.restrictions,
    trainingWeekdays: input.trainingWeekdays,
    minutesPerSession: input.minutesPerSession,
    goal: input.goal,
  };
}

/** Empty or unreadable text becomes undefined so the schema reports a field message. */
const num = (text: string): number | undefined => {
  const value = parseDecimal(text);
  return Number.isNaN(value) ? undefined : value;
};

export function draftToRaw(d: Draft) {
  return {
    sex: d.sex ?? undefined,
    birthDate: d.birthDate,
    heightCm: num(d.heightCm),
    weightKg: num(d.weightKg),
    waistCm: num(d.waistCm),
    activityFactor: d.activityFactor ?? undefined,
    restrictions: d.restrictions,
    trainingWeekdays: d.trainingWeekdays,
    minutesPerSession: d.minutesPerSession,
    goal: d.goal ?? undefined,
  };
}

const STEP_SCHEMAS = { body: bodySchema, restrictions: restrictionsSchema, routine: routineSchema };

/** First error message for a step, or null when the step is valid. */
export function validateStep(step: StepId, d: Draft): string | null {
  const result = STEP_SCHEMAS[step].safeParse(draftToRaw(d));
  return result.success ? null : (result.error.issues[0]?.message ?? "Confira os dados.");
}

export function draftToInput(d: Draft): ProfileInput | null {
  const result = profileInputSchema.safeParse(draftToRaw(d));
  return result.success ? result.data : null;
}
