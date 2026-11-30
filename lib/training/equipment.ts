/**
 * Equipment is one specific piece of the gym ("Leg press", not just "machine"), because a gym
 * can have one machine and lack another. Dumbbells (with a bench) and body weight are assumed
 * to exist in every gym, so the app never asks about them.
 */
export const ALWAYS_AVAILABLE = ["dumbbell", "bodyweight"] as const;

export const EQUIPMENT_LABELS: Record<string, string> = {
  dumbbell: "Halteres e banco",
  bodyweight: "Peso do corpo",
  barbell: "Barra livre com banco",
  cable: "Polia (cabo)",
  lat_pulldown: "Puxada alta (pulley)",
  seated_row_machine: "Remada sentada (máquina)",
  chest_press_machine: "Supino na máquina",
  pec_deck_machine: "Crucifixo na máquina (voador)",
  leg_press_machine: "Leg press",
  leg_extension_machine: "Cadeira extensora",
  leg_curl_lying_machine: "Mesa flexora",
  leg_curl_seated_machine: "Flexora sentada",
  calf_standing_machine: "Panturrilha em pé (máquina)",
  calf_seated_machine: "Panturrilha sentada (máquina)",
  hip_abductor_machine: "Cadeira abdutora",
  biceps_curl_machine: "Rosca na máquina",
};

export function isAlwaysAvailable(equipment: string): boolean {
  return (ALWAYS_AVAILABLE as readonly string[]).includes(equipment);
}
