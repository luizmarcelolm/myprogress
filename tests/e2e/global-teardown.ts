import { and, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { errorLog } from "@/db/schema";
import { cleanupE2eData } from "./helpers";

export default async function globalTeardown() {
  await cleanupE2eData();
  // The "usuário comum chama ação de admin" test makes the server log a "Forbidden" on purpose.
  const since = process.env.E2E_STARTED_AT;
  if (since) {
    await db
      .delete(errorLog)
      .where(
        and(
          eq(errorLog.message, "Forbidden"),
          eq(errorLog.route, "/perfil/administracao"),
          gte(errorLog.lastSeenAt, new Date(since)),
        ),
      );
  }
}
