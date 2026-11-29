import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

// One pool per process (also across dev hot reloads). It only connects on the first query,
// so importing this at build time is safe. Idle sockets are dropped quickly: Neon suspends
// the database after 5 minutes and a socket kept past that point is dead on the next use.
const globalForDb = globalThis as unknown as { pool?: Pool };

function createPool(): Pool {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    idleTimeoutMillis: 10_000,
  });
  // A dropped idle connection must not crash the process; the pool opens a new one.
  pool.on("error", () => undefined);
  return pool;
}

const pool = (globalForDb.pool ??= createPool());
export const db = drizzle(pool, { schema });
export type Db = typeof db;
export { schema };
