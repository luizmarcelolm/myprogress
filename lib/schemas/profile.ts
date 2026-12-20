import { z } from "zod";
import { ACTIVITY_FACTORS } from "@/lib/nutrition/constants";
import { ageOn, todayInSaoPaulo } from "@/lib/profile/age";
import { MAX_TRAINING_WEEKDAYS, MIN_TRAINING_WEEKDAYS } from "@/lib/training/weekdays";

export const RESTRICTIONS = ["knee", "shoulder", "lower_back"] as const;
export type Restriction = (typeof RESTRICTIONS)[number];

export const RESTRICTION_LABELS: Record<Restriction, string> = {
  knee: "Joelho",
  shoulder: "Ombro",
  lower_back: "Lombar",
};

// Ranges only reject typing mistakes; they are not training or diet rules.
export const MIN_AGE = 14;
export const MAX_AGE = 100;

const isoDate = z
  .string({ error: "Informe a data de nascimento." })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data de nascimento.")
  .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), "Data inválida.")
  .refine((value) => {
    const age = ageOn(value, todayInSaoPaulo());
    return age >= MIN_AGE && age <= MAX_AGE;
  }, `Idade entre ${MIN_AGE} e ${MAX_AGE} anos.`);

export const bodySchema = z.object({
  sex: z.enum(["male", "female"], { error: "Escolha o sexo." }),
  birthDate: isoDate,
  heightCm: z
    .number({ error: "Informe a altura em cm." })
    .min(120, "Altura entre 120 e 230 cm.")
    .max(230, "Altura entre 120 e 230 cm."),
  weightKg: z
    .number({ error: "Informe o peso em kg." })
    .min(30, "Peso entre 30 e 300 kg.")
    .max(300, "Peso entre 30 e 300 kg."),
  waistCm: z
    .number({ error: "Informe a cintura em cm." })
    .min(40, "Cintura entre 40 e 200 cm.")
    .max(200, "Cintura entre 40 e 200 cm."),
  activityFactor: z
    .number({ error: "Escolha o nível de atividade." })
    .refine((f) => ACTIVITY_FACTORS.includes(f), "Escolha o nível de atividade."),
});

export const restrictionsSchema = z.object({
  restrictions: z
    .array(z.enum(RESTRICTIONS))
    .max(RESTRICTIONS.length)
    .refine((list) => new Set(list).size === list.length, "Restrições repetidas."),
});

const TRAINING_WEEKDAYS_ERROR = `Marque de ${MIN_TRAINING_WEEKDAYS} a ${MAX_TRAINING_WEEKDAYS} dias de treino.`;

export const routineSchema = z.object({
  /** Training weekdays (1 = Monday ... 7 = Sunday); the days left out are rest days. */
  trainingWeekdays: z
    .array(z.number().int().min(1).max(7), { error: TRAINING_WEEKDAYS_ERROR })
    .refine((list) => new Set(list).size === list.length, "Dias repetidos.")
    .refine(
      (list) => list.length >= MIN_TRAINING_WEEKDAYS && list.length <= MAX_TRAINING_WEEKDAYS,
      TRAINING_WEEKDAYS_ERROR,
    ),
  minutesPerSession: z
    .number({ error: "Informe os minutos por treino." })
    .int()
    .min(30, "Treino entre 30 e 120 minutos.")
    .max(120, "Treino entre 30 e 120 minutos."),
});

export const goalSchema = z.object({
  goal: z.enum(["recomposition", "muscle_gain"], { error: "Escolha o perfil." }),
});

export const profileInputSchema = bodySchema
  .extend(restrictionsSchema.shape)
  .extend(routineSchema.shape)
  .extend(goalSchema.shape);

export type ProfileInput = z.infer<typeof profileInputSchema>;
