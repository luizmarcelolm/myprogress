import { and, count, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { userEquipment } from "@/db/schema";

/** Pieces of equipment the person said their gym does not have. */
export async function getUnavailableEquipment(userId: string): Promise<Set<string>> {
  const rows = await db
    .select({ equipment: userEquipment.equipment })
    .from(userEquipment)
    .where(and(eq(userEquipment.userId, userId), eq(userEquipment.available, false)));
  return new Set(rows.map((r) => r.equipment));
}

/** What the person answered for each piece of equipment (the ones never asked are missing). */
export async function getEquipmentAnswers(userId: string): Promise<Record<string, boolean>> {
  const rows = await db
    .select({ equipment: userEquipment.equipment, available: userEquipment.available })
    .from(userEquipment)
    .where(eq(userEquipment.userId, userId));
  return Object.fromEntries(rows.map((r) => [r.equipment, r.available]));
}

/** Saves the yes/no answers (equipment -> available), replacing earlier answers. */
export async function saveEquipmentAnswers(
  userId: string,
  answers: Record<string, boolean>,
): Promise<void> {
  const rows = Object.entries(answers).map(([equipment, available]) => ({
    id: crypto.randomUUID(),
    userId,
    equipment,
    available,
  }));
  if (rows.length === 0) return;
  await db
    .insert(userEquipment)
    .values(rows)
    .onConflictDoUpdate({
      target: [userEquipment.userId, userEquipment.equipment],
      set: { available: sql`excluded.available` },
    });
}

/** True once the person went through the equipment questions of the setup. */
export async function hasEquipmentAnswers(userId: string): Promise<boolean> {
  const [row] = await db
    .select({ total: count() })
    .from(userEquipment)
    .where(eq(userEquipment.userId, userId));
  return (row?.total ?? 0) > 0;
}
