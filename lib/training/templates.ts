import type { Split, Template, TemplateDay, TemplateItem } from "./types";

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

// ---- 4 and 3 days: PROPOSAL, not defined in the scope ----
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

export const TEMPLATES: Record<3 | 4 | 5, Template> = {
  3: { split: "full_body", days: THREE_DAY },
  4: { split: "upper_lower", days: FOUR_DAY },
  5: { split: "upper_lower_push_pull_legs", days: FIVE_DAY },
};

/** Which divisions are a proposal waiting for review (everything but the 5-day model). */
export const PROPOSED_SPLITS: readonly Split[] = ["full_body", "upper_lower"];

/** Division chosen by the days per week (docs/escopo.md 4.1). */
export function templateFor(trainingDays: 3 | 4 | 5): Template {
  return TEMPLATES[trainingDays];
}
