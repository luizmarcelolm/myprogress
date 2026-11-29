import { z } from "zod";

const id = z.string().min(1).max(64);

export const logSetSchema = z.object({
  id: z.string().uuid(),
  sessionId: id,
  planExerciseId: id,
  exerciseId: id,
  setNumber: z.number().int().min(1).max(10),
  weightKg: z.number().min(0).max(1000),
  reps: z.number().int().min(1).max(100),
  effort: z.enum(["easy", "on_point", "hard"]),
});
export type LogSetInput = z.infer<typeof logSetSchema>;

export const finishWorkoutSchema = z.object({
  sessionId: id,
  finishedAt: z.string().datetime(),
  cardio: z.enum(["treadmill", "bike"]).optional(),
});
export type FinishWorkoutInput = z.infer<typeof finishWorkoutSchema>;

export const plateWeightSchema = z.number().min(0.5).max(50);
