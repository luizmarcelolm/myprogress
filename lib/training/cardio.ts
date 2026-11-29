// Optional cardio after the workout (docs/escopo.md 4.8): treadmill walk, about 15 min,
// 2 to 3 times a week, no running. The bike is an addition chosen by the owner (same 15 min).
export const CARDIO_KINDS = ["treadmill", "bike"] as const;
export type CardioKind = (typeof CARDIO_KINDS)[number];

export const CARDIO_LABELS: Record<CardioKind, string> = {
  treadmill: "Esteira inclinada",
  bike: "Bicicleta",
};

export const CARDIO_MINUTES = 15;
export const CARDIO_WEEKLY_GOAL = "2 a 3";
