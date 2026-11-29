import { neon, Pool } from "@neondatabase/serverless";
import { drizzle as drizzleHttp } from "drizzle-orm/neon-http";
import { drizzle as drizzlePool } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

// Nothing connects at import time, so the build works without a database. With no
// DATABASE_URL, queries fail at runtime with a connection error instead.
const url = process.env.DATABASE_URL ?? "postgresql://missing:missing@missing.invalid/missing";

/**
 * Default client: one HTTPS request per query. Opening several WebSockets at once failed
 * intermittently ("non-101 status code") against the Neon free tier, and HTTP also skips
 * the connection setup on cold starts. It has no interactive transactions.
 */
export const db = drizzleHttp(neon(url), { schema });

// WebSocket pool, used only where a real transaction is needed (see `dbTx`).
// One per process, also across dev hot reloads. Idle sockets are dropped quickly because Neon
// suspends the database after 5 minutes and a socket kept past that is dead on next use.
const globalForDb = globalThis as unknown as { pool?: Pool };

function createPool(): Pool {
  const pool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000 });
  // A dropped idle connection must not crash the process; the pool opens a new one.
  pool.on("error", () => undefined);
  return pool;
}

/** Client with interactive transactions (`dbTx.transaction(...)`). Use only for multi-step writes. */
export const dbTx = drizzlePool((globalForDb.pool ??= createPool()), { schema });

export type DbTx = typeof dbTx;
export { schema };
