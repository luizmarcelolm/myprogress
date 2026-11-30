import type { Restriction } from "@/lib/schemas/profile";
import type { Template, TemplateDay, TemplateItem, TrainingDays } from "./types";

const item = (slug: string, sets: number, repMin: number, repMax: number): TemplateItem => ({
  slug,
  sets,
  repMin,
  repMax,
});

// ---- 5 days: the model plan of docs/escopo.md 4.2 (exactly as written) ----

const FIVE_DAY: TemplateDay[] = [
  {
    name: "Superior",
    items: [
      item("supino-halteres", 3, 8, 12),
      item("remada-sentada-maquina", 3, 8, 12),
      item("puxada-frontal", 3, 8, 12),
      item("elevacao-lateral", 3, 12, 15),
      item("rosca-alternada", 2, 10, 15),
      item("triceps-polia", 2, 10, 15),
    ],
  },
  {
    name: "Inferior",
    items: [
      item("elevacao-pelvica", 3, 8, 12),
      item("mesa-flexora", 3, 10, 15),
      item("leg-press-parcial", 3, 12, 15),
      item("stiff-halteres", 3, 8, 12),
      item("panturrilha-em-pe", 3, 10, 15),
    ],
  },
  {
    name: "Empurrar",
    items: [
      item("supino-maquina", 3, 8, 12),
      item("supino-inclinado-halteres", 3, 8, 12),
      item("crucifixo-maquina", 3, 10, 15),
      item("elevacao-lateral", 3, 12, 15),
      item("triceps-corda", 3, 10, 15),
    ],
  },
  {
    name: "Puxar",
    items: [
      item("puxada-neutra", 3, 8, 12),
      item("remada-unilateral-halter", 3, 8, 12),
      item("face-pull", 3, 12, 15),
      item("rosca-martelo", 3, 10, 15),
      item("rosca-maquina", 2, 10, 15),
    ],
  },
  {
    name: "Pernas",
    items: [
      item("elevacao-pelvica", 3, 8, 12),
      item("flexora-sentada", 3, 10, 15),
      item("abducao-quadril", 3, 12, 15),
      item("leg-press-parcial", 3, 12, 15),
      item("panturrilha-sentada", 3, 10, 15),
    ],
  },
];

// ---- 5 days with no restriction marked: PROPOSAL (docs/escopo.md 4.2b) ----
// The 4.2 table was written for sore knees and shoulders. For someone with no restriction the
// scope had no model, so this one keeps the same division, the same 5 to 6 exercises per workout and
// the same sets and repetitions, and adds the exercises the restrictions had left out: barbell bench
// press, barbell squat, full-range leg press, leg extension and dumbbell shoulder press. Each muscle
// is trained twice a week with 9 to 12 direct weekly sets (arms get the rest from presses and pulls).
// Built from the sources of docs/escopo.md 10.4 (ACSM 2026 position stand, volume reviews); the
// choice of exercises is a proposal for the owner, or whoever coaches them, to review.

const FIVE_DAY_NO_RESTRICTION: TemplateDay[] = [
  {
    name: "Superior",
    items: [
      item("supino-reto-barra", 3, 8, 12),
      item("supino-inclinado-halteres", 3, 8, 12),
      item("remada-sentada-maquina", 3, 8, 12),
      item("puxada-frontal", 3, 8, 12),
      item("elevacao-lateral", 3, 12, 15),
      item("triceps-polia", 2, 10, 15),
    ],
  },
  {
    name: "Inferior",
    items: [
      item("agachamento-livre", 3, 8, 12),
      item("stiff-halteres", 3, 8, 12),
      item("leg-press", 3, 10, 15),
      item("mesa-flexora", 3, 10, 15),
      item("panturrilha-em-pe", 3, 10, 15),
    ],
  },
  {
    name: "Empurrar",
    items: [
      item("desenvolvimento-halteres", 3, 8, 12),
      item("supino-maquina", 3, 8, 12),
      item("crucifixo-maquina", 3, 10, 15),
      item("elevacao-lateral", 3, 12, 15),
      item("triceps-corda", 3, 10, 15),
    ],
  },
  { ...(FIVE_DAY[3] as TemplateDay) },
  {
    name: "Pernas",
    items: [
      item("elevacao-pelvica", 3, 8, 12),
      item("cadeira-extensora", 3, 10, 15),
      item("flexora-sentada", 3, 10, 15),
      item("abducao-quadril", 3, 12, 15),
      item("panturrilha-sentada", 3, 10, 15),
    ],
  },
];

// ---- 3 and 4 days: PROPOSAL, not defined in the scope ----
// The scope gives only the divisions (4.1). These lists reuse the exercises of the 5-day model,
// keep its sets and repetitions, and use 5 to 6 exercises per workout. To be reviewed by the owner.

const UPPER_A = FIVE_DAY[0] as TemplateDay;
const LOWER_A = FIVE_DAY[1] as TemplateDay;
const LOWER_B = FIVE_DAY[4] as TemplateDay;

const FOUR_DAY: TemplateDay[] = [
  { ...UPPER_A, name: "Superior A" },
  { ...LOWER_A, name: "Inferior A" },
  {
    name: "Superior B",
    items: [
      item("supino-inclinado-halteres", 3, 8, 12),
      item("puxada-neutra", 3, 8, 12),
      item("remada-unilateral-halter", 3, 8, 12),
      item("face-pull", 3, 12, 15),
      item("rosca-martelo", 2, 10, 15),
      item("triceps-corda", 2, 10, 15),
    ],
  },
  { ...LOWER_B, name: "Inferior B" },
];

// Full body: both workouts touch every major muscle (arms through the pulling and pressing).
const FULL_BODY_A: TemplateDay = {
  name: "Corpo inteiro A",
  items: [
    item("supino-halteres", 3, 8, 12),
    item("remada-sentada-maquina", 3, 8, 12),
    item("leg-press-parcial", 3, 12, 15),
    item("elevacao-pelvica", 3, 8, 12),
    item("elevacao-lateral", 3, 12, 15),
    item("mesa-flexora", 3, 10, 15),
  ],
};

const FULL_BODY_B: TemplateDay = {
  name: "Corpo inteiro B",
  items: [
    item("supino-inclinado-halteres", 3, 8, 12),
    item("puxada-neutra", 3, 8, 12),
    item("leg-press-parcial", 3, 12, 15),
    item("stiff-halteres", 3, 8, 12),
    item("face-pull", 3, 12, 15),
    item("panturrilha-em-pe", 3, 10, 15),
  ],
};

const THREE_DAY: TemplateDay[] = [FULL_BODY_A, FULL_BODY_B, FULL_BODY_A];

// ---- 2 and 6 days: PROPOSAL, not defined in the scope ----
// 2 days: the two full-body workouts, A / B (each muscle once per workout, twice a week).
// 6 days: push / pull / legs twice. Only exercises of the 5-day model; the second legs day is its
// "Inferior" workout, so the week does not repeat the same legs twice. To be reviewed by the owner.

const TWO_DAY: TemplateDay[] = [FULL_BODY_A, FULL_BODY_B];

const PUSH = FIVE_DAY[2] as TemplateDay;
const PULL = FIVE_DAY[3] as TemplateDay;
const LEGS = FIVE_DAY[4] as TemplateDay;

const SIX_DAY: TemplateDay[] = [
  { ...PUSH, name: "Empurrar A" },
  { ...PULL, name: "Puxar A" },
  { ...LEGS, name: "Pernas A" },
  { ...PUSH, name: "Empurrar B" },
  { ...PULL, name: "Puxar B" },
  { ...LOWER_A, name: "Pernas B" },
];

export const TEMPLATES: Record<TrainingDays, Template> = {
  2: { split: "full_body", days: TWO_DAY },
  3: { split: "full_body", days: THREE_DAY },
  4: { split: "upper_lower", days: FOUR_DAY },
  5: { split: "upper_lower_push_pull_legs", days: FIVE_DAY },
  6: { split: "push_pull_legs", days: SIX_DAY },
};

/** The 5-day model without restrictions only exists for people who marked none (docs/escopo.md 4.2b). */
const usesUnrestrictedModel = (trainingDays: TrainingDays, restrictions: readonly Restriction[]) =>
  trainingDays === 5 && restrictions.length === 0;

/** Division chosen by the days per week (docs/escopo.md 4.1) and by the restrictions marked. */
export function templateFor(
  trainingDays: TrainingDays,
  restrictions: readonly Restriction[],
): Template {
  if (usesUnrestrictedModel(trainingDays, restrictions)) {
    return { split: "upper_lower_push_pull_legs", days: FIVE_DAY_NO_RESTRICTION };
  }
  return TEMPLATES[trainingDays];
}

/**
 * Warning shown over a plan that is a proposal waiting for review: every division other than the
 * 5-day model of the scope (4.2), and the 5-day model for people with no restriction (4.2b).
 */
export function proposalNote(
  trainingDays: TrainingDays,
  restrictions: readonly Restriction[],
): string | null {
  const review = "Peça para revisar com quem acompanha seu treino.";
  if (usesUnrestrictedModel(trainingDays, restrictions)) {
    return `Este plano de 5 dias, para quem não marcou restrição, é uma proposta baseada em pesquisa (ACSM 2026 e revisões sobre volume e frequência). ${review}`;
  }
  if (trainingDays === 5) return null;
  return `Este plano de ${trainingDays} dias é uma proposta montada a partir do modelo de 5 dias. ${review}`;
}
