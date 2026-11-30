import { z } from "zod";
import { ASKABLE_EQUIPMENT } from "@/lib/training/askable-equipment";

/** Yes/no per piece of equipment (equipment -> the gym has it). Unknown names are refused. */
export const equipmentAnswersSchema = z
  .record(z.string(), z.boolean())
  .refine(
    (answers) => Object.keys(answers).every((key) => ASKABLE_EQUIPMENT.includes(key)),
    "Equipamento inválido.",
  );
