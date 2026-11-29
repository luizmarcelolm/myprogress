import { sql } from "drizzle-orm";
import { db } from "@/db";
import { exercise, exerciseSubstitute } from "@/db/schema";
import { CATALOG } from "@/lib/training/catalog";
import { exerciseImage } from "@/lib/training/images";
import { restSeconds } from "@/lib/training/rest";

/**
 * Writes the catalog (lib/training/catalog) to the database. Safe to run again: exercises are
 * upserted by slug, and the substitute lists are rewritten.
 */
export async function seedExerciseRows(): Promise<number> {
  const rows = CATALOG.map((e) => ({
    id: crypto.randomUUID(),
    slug: e.slug,
    sourceId: e.sourceId,
    namePt: e.namePt,
    instructionsPt: e.instructionsPt,
    imagePaths: [exerciseImage(e.slug, 0), exerciseImage(e.slug, 1)],
    primaryMuscle: e.primaryMuscle,
    secondaryMuscles: e.secondaryMuscles,
    equipment: e.equipment,
    isCompound: e.isCompound,
    kneeLoad: e.kneeLoad,
    shoulderLoad: e.shoulderLoad,
    restSeconds: restSeconds(e.isCompound),
  }));

  // Keep the existing id on conflict: plan and history rows point to it.
  await db
    .insert(exercise)
    .values(rows)
    .onConflictDoUpdate({
      target: exercise.slug,
      set: {
        sourceId: sql`excluded.source_id`,
        namePt: sql`excluded.name_pt`,
        instructionsPt: sql`excluded.instructions_pt`,
        imagePaths: sql`excluded.image_paths`,
        primaryMuscle: sql`excluded.primary_muscle`,
        secondaryMuscles: sql`excluded.secondary_muscles`,
        equipment: sql`excluded.equipment`,
        isCompound: sql`excluded.is_compound`,
        kneeLoad: sql`excluded.knee_load`,
        shoulderLoad: sql`excluded.shoulder_load`,
        restSeconds: sql`excluded.rest_seconds`,
      },
    });

  const ids = new Map(
    (await db.select({ id: exercise.id, slug: exercise.slug }).from(exercise)).map((r) => [
      r.slug,
      r.id,
    ]),
  );
  const links = CATALOG.flatMap((e) =>
    e.substitutes.map((substitute, index) => ({
      exerciseId: ids.get(e.slug) as string,
      substituteId: ids.get(substitute) as string,
      priority: index + 1,
    })),
  );
  await db.batch([
    db.delete(exerciseSubstitute),
    ...(links.length > 0 ? [db.insert(exerciseSubstitute).values(links)] : []),
  ]);
  return rows.length;
}
