import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { withConnectRetry } from "./fetch-retry";
import * as schema from "./schema";

// Nothing connects at import time, so the build works without a database. With no
// DATABASE_URL, queries fail at runtime with a connection error instead.
const url = process.env.DATABASE_URL ?? "postgresql://missing:missing@missing.invalid/missing";

// Brief network blips while connecting are retried (connection phase only, see fetch-retry.ts).
neonConfig.fetchFunction = withConnectRetry(fetch);

/**
 * One HTTPS request per query. The WebSocket driver failed intermittently against the Neon
 * free tier ("non-101 status code" while opening connections), so the app does not use it.
 * There are no interactive transactions: multi-statement writes use `db.batch([...])`, which
 * Neon runs atomically, or a conditional UPDATE followed by a compensating step.
 */
export const db = drizzle(neon(url), { schema });
export { schema };
