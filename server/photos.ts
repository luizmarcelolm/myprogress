import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { progressPhoto } from "@/db/schema";
import { todayInSaoPaulo } from "@/lib/profile/age";
import { monthOf, needsMonthlyPhoto } from "@/lib/photos/month";

export type PhotoItem = { id: string; month: string; takenOn: string };

/** The photos of the user, newest first. Never selects the image bytes. */
export async function listPhotos(userId: string): Promise<PhotoItem[]> {
  return db
    .select({ id: progressPhoto.id, month: progressPhoto.month, takenOn: progressPhoto.takenOn })
    .from(progressPhoto)
    .where(eq(progressPhoto.userId, userId))
    .orderBy(desc(progressPhoto.month));
}

/** True while this month still has no photo (the popup then asks on every opening). */
export async function needsPhotoThisMonth(userId: string): Promise<boolean> {
  const today = todayInSaoPaulo();
  const rows = await db
    .select({ month: progressPhoto.month })
    .from(progressPhoto)
    .where(and(eq(progressPhoto.userId, userId), eq(progressPhoto.month, monthOf(today))))
    .limit(1);
  return needsMonthlyPhoto(
    rows.map((r) => r.month),
    today,
  );
}

/**
 * Replaces the image of a month that already has a photo (the date it was taken stays).
 * The row gets a new id, because the browser keeps each photo address for a long time.
 */
export async function replacePastPhoto(
  userId: string,
  month: string,
  mime: string,
  data: Buffer,
): Promise<boolean> {
  const rows = await db
    .update(progressPhoto)
    .set({ id: crypto.randomUUID(), mime, data })
    .where(and(eq(progressPhoto.userId, userId), eq(progressPhoto.month, month)))
    .returning({ id: progressPhoto.id });
  return rows.length > 0;
}

/** Saves the photo of the current month; sending again in the same month replaces it. */
export async function savePhoto(userId: string, mime: string, data: Buffer): Promise<void> {
  const today = todayInSaoPaulo();
  await db
    .insert(progressPhoto)
    .values({
      id: crypto.randomUUID(),
      userId,
      month: monthOf(today),
      takenOn: today,
      mime,
      data,
    })
    .onConflictDoUpdate({
      target: [progressPhoto.userId, progressPhoto.month],
      set: { id: crypto.randomUUID(), takenOn: today, mime, data },
    });
}

/** The image of one photo, only if it belongs to the user. */
export async function getPhotoImage(userId: string, id: string) {
  const [row] = await db
    .select({ mime: progressPhoto.mime, data: progressPhoto.data })
    .from(progressPhoto)
    .where(and(eq(progressPhoto.id, id), eq(progressPhoto.userId, userId)))
    .limit(1);
  return row ?? null;
}
