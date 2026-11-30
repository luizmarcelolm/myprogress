import { z } from "zod";
import { ACTIVITY_FACTORS } from "@/lib/nutrition/constants";
import { ageOn, todayInSaoPaulo } from "@/lib/profile/age";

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

export const routineSchema = z.object({
  trainingDays: z.union([z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6)], {
    error: "Escolha de 2 a 6 dias.",
  }),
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
