import { asc, eq } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { db } from "@/db";
import { account, session, user } from "@/db/schema";

export class EmailTakenError extends Error {}

export type NewUser = {
  name: string;
  email: string;
  password: string;
  role: "admin" | "user";
};

const UNIQUE_VIOLATION = "23505";

function isUniqueViolation(error: unknown): boolean {
  const e = error as { code?: string; cause?: { code?: string } };
  return e.code === UNIQUE_VIOLATION || e.cause?.code === UNIQUE_VIOLATION;
}

/** Creates a user with an e-mail/password credential (both rows in one atomic batch). */
export async function createCredentialUser(input: NewUser): Promise<string> {
  const [existing] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, input.email))
    .limit(1);
  if (existing) throw new EmailTakenError();
  const id = crypto.randomUUID();
  const password = await hashPassword(input.password);
  try {
    await db.batch([
      db.insert(user).values({ id, name: input.name, email: input.email, role: input.role }),
      db.insert(account).values({
        id: crypto.randomUUID(),
        accountId: id,
        providerId: "credential",
        userId: id,
        password,
      }),
    ]);
  } catch (error) {
    // Two sign-ups with the same e-mail at the same instant: the unique index decides.
    if (isUniqueViolation(error)) throw new EmailTakenError();
    throw error;
  }
  return id;
}

export async function listUsers() {
  return db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt,
    })
    .from(user)
    .orderBy(asc(user.createdAt));
}

/** Blocking also ends every open session of that user (one atomic batch). */
export async function setUserStatus(userId: string, status: "active" | "blocked") {
  const update = db.update(user).set({ status, updatedAt: new Date() }).where(eq(user.id, userId));
  if (status === "blocked") {
    await db.batch([update, db.delete(session).where(eq(session.userId, userId))]);
  } else {
    await update;
  }
}

/** Cascades remove the person's sessions, accounts and (later) all personal data. */
export async function deleteUser(userId: string) {
  await db.delete(user).where(eq(user.id, userId));
}
