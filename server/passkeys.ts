import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { passkey } from "@/db/schema";

export type PasskeyRow = { id: string; credentialId: string; createdAt: string | null };

/** The phones the person registered for fingerprint sign-in. Only that person's rows, by user id. */
export async function listPasskeys(userId: string): Promise<PasskeyRow[]> {
  const rows = await db
    .select({ id: passkey.id, credentialId: passkey.credentialID, createdAt: passkey.createdAt })
    .from(passkey)
    .where(eq(passkey.userId, userId))
    .orderBy(desc(passkey.createdAt));
  return rows.map((row) => ({
    id: row.id,
    credentialId: row.credentialId,
    createdAt: row.createdAt?.toISOString() ?? null,
  }));
}
