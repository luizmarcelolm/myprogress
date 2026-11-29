import { desc, eq, isNotNull, isNull, lt, sql, count } from "drizzle-orm";
import { db } from "@/db";
import { errorLog } from "@/db/schema";
import { fingerprintOf, sanitizeError, sanitizeRoute } from "@/lib/errors/sanitize";

export type ErrorInput = {
  source: "server" | "client";
  route: string;
  message: string;
  stack?: string | null;
  userId?: string | null;
  level?: "error" | "warning";
};

export const ERROR_RETENTION_DAYS = 90;

/**
 * Writes an error to `error_log` after cleaning it (no secrets, tokens, cookies, e-mails or query
 * values). Equal errors (same message and route) add to a counter. Never throws: logging an error
 * must not cause another one.
 */
export async function logError(input: ErrorInput): Promise<void> {
  try {
    const route = sanitizeRoute(input.route);
    const { message, stack } = sanitizeError({ message: input.message, stack: input.stack });
    await db
      .insert(errorLog)
      .values({
        id: crypto.randomUUID(),
        fingerprint: fingerprintOf(message, route),
        source: input.source,
        level: input.level ?? "error",
        route,
        message,
        stack,
        userId: input.userId ?? null,
      })
      .onConflictDoUpdate({
        target: errorLog.fingerprint,
        // The same error again: one more occurrence, and it is open again if it had been resolved.
        set: { count: sql`${errorLog.count} + 1`, lastSeenAt: new Date(), resolvedAt: null },
      });
    await deleteOldErrors();
  } catch {
    // Nothing else to do: the error log itself is unavailable.
  }
}

/** Errors last seen more than 90 days ago are deleted on their own. */
export async function deleteOldErrors(days = ERROR_RETENTION_DAYS): Promise<void> {
  const limit = new Date(Date.now() - days * 86_400_000);
  await db.delete(errorLog).where(lt(errorLog.lastSeenAt, limit));
}

export type ErrorState = "open" | "resolved";

/** Most recent first (docs/escopo.md 3.8). */
export async function listErrors(state: ErrorState, limit = 50) {
  return db
    .select()
    .from(errorLog)
    .where(state === "open" ? isNull(errorLog.resolvedAt) : isNotNull(errorLog.resolvedAt))
    .orderBy(desc(errorLog.lastSeenAt))
    .limit(limit);
}

/** The counter shown on the Administração item of the Perfil. */
export async function countOpenErrors(): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(errorLog)
    .where(isNull(errorLog.resolvedAt));
  return row?.total ?? 0;
}

export async function resolveError(id: string): Promise<void> {
  await db.update(errorLog).set({ resolvedAt: new Date() }).where(eq(errorLog.id, id));
}
