import { asc, eq } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { db, dbTx, type DbTx } from "@/db";
import { account, session, user } from "@/db/schema";

type Executor = Pick<DbTx, "select" | "insert">;

export class EmailTakenError extends Error {}

export type NewUser = {
  name: string;
  email: string;
  password: string;
  role: "admin" | "user";
};

/** Creates a user with an e-mail/password credential. Works inside a transaction. */
export async function createCredentialUser(tx: Executor, input: NewUser): Promise<string> {
  const [existing] = await tx
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, input.email))
    .limit(1);
  if (existing) throw new EmailTakenError();
  const id = crypto.randomUUID();
  const password = await hashPassword(input.password);
  await tx.insert(user).values({ id, name: input.name, email: input.email, role: input.role });
  await tx.insert(account).values({
    id: crypto.randomUUID(),
    accountId: id,
    providerId: "credential",
    userId: id,
    password,
  });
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

/** Blocking also ends every open session of that user. */
export async function setUserStatus(userId: string, status: "active" | "blocked") {
  await dbTx.transaction(async (tx) => {
    await tx.update(user).set({ status, updatedAt: new Date() }).where(eq(user.id, userId));
    if (status === "blocked") await tx.delete(session).where(eq(session.userId, userId));
  });
}

/** Cascades remove the person's sessions, accounts and (later) all personal data. */
export async function deleteUser(userId: string) {
  await db.delete(user).where(eq(user.id, userId));
}
