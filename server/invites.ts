import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { invite } from "@/db/schema";
import {
  generateInviteToken,
  hashInviteToken,
  inviteExpiry,
  inviteStatus,
  isWellFormedToken,
  type InviteStatus,
} from "@/lib/invite/token";
import { createCredentialUser, EmailTakenError } from "@/server/users";

export class InviteInvalidError extends Error {}
export { EmailTakenError };

export async function createInvite(adminId: string) {
  const token = generateInviteToken();
  const createdAt = new Date();
  const expiresAt = inviteExpiry(createdAt);
  await db.insert(invite).values({
    id: crypto.randomUUID(),
    tokenHash: hashInviteToken(token),
    createdBy: adminId,
    createdAt,
    expiresAt,
  });
  return { token, expiresAt };
}

export async function listPendingInvites() {
  return db
    .select({ id: invite.id, createdAt: invite.createdAt, expiresAt: invite.expiresAt })
    .from(invite)
    .where(and(isNull(invite.usedAt), isNull(invite.revokedAt), gt(invite.expiresAt, new Date())))
    .orderBy(desc(invite.createdAt));
}

export async function revokeInvite(id: string) {
  await db
    .update(invite)
    .set({ revokedAt: new Date() })
    .where(and(eq(invite.id, id), isNull(invite.usedAt), isNull(invite.revokedAt)));
}

/** Read-only check used to render the signup page. */
export async function lookupInvite(token: string): Promise<InviteStatus | "unknown"> {
  if (!isWellFormedToken(token)) return "unknown";
  const [row] = await db
    .select({ expiresAt: invite.expiresAt, usedAt: invite.usedAt, revokedAt: invite.revokedAt })
    .from(invite)
    .where(eq(invite.tokenHash, hashInviteToken(token)))
    .limit(1);
  return row ? inviteStatus(row, new Date()) : "unknown";
}

type Registration = { token: string; name: string; email: string; password: string };

/**
 * Consumes the invite, then creates the account. The conditional UPDATE is atomic, so the
 * invite is single-use even under concurrent requests. If creating the account fails
 * (e.g. e-mail taken), the invite is released again so the person can retry.
 */
export async function registerWithInvite(input: Registration) {
  if (!isWellFormedToken(input.token)) throw new InviteInvalidError();
  const consumed = await db
    .update(invite)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(invite.tokenHash, hashInviteToken(input.token)),
        isNull(invite.usedAt),
        isNull(invite.revokedAt),
        gt(invite.expiresAt, new Date()),
      ),
    )
    .returning({ id: invite.id });
  const claimed = consumed[0];
  if (!claimed) throw new InviteInvalidError();
  try {
    const userId = await createCredentialUser({
      name: input.name,
      email: input.email,
      password: input.password,
      role: "user",
    });
    await db.update(invite).set({ usedBy: userId }).where(eq(invite.id, claimed.id));
  } catch (error) {
    await db.update(invite).set({ usedAt: null }).where(eq(invite.id, claimed.id));
    throw error;
  }
}
