// Helpers of `npm run backup` and `npm run restore` (docs/escopo.md 2, "Backup").

/** "backup-20260302-0715.dump" (São Paulo time). */
export function backupFileName(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return `backup-${get("year")}${get("month")}${get("day")}-${get("hour")}${get("minute")}.dump`;
}

/** pg_dump: a full copy of the database in the compact custom format. */
export function dumpArgs(databaseUrl: string, file: string): string[] {
  return ["--format=custom", "--no-owner", "--no-privileges", "--file", file, databaseUrl];
}

/** pg_restore: replaces what is in the database with the backup. */
export function restoreArgs(databaseUrl: string, file: string): string[] {
  return ["--clean", "--if-exists", "--no-owner", "--no-privileges", "--dbname", databaseUrl, file];
}

/** The restore replaces data, so it only runs after the exact word is typed. */
export const RESTORE_WORD = "RESTAURAR";
export const isRestoreConfirmed = (answer: string): boolean => answer.trim() === RESTORE_WORD;

/** Where the backup goes, without the password: "ep-cool-123.neon.tech/neondb". */
export function describeDatabase(databaseUrl: string): string {
  try {
    const url = new URL(databaseUrl);
    return `${url.host}${url.pathname}`;
  } catch {
    return "(endereço inválido)";
  }
}

/** Newest first; only the files this app makes. */
export function sortBackups(files: readonly string[]): string[] {
  return files
    .filter((f) => /^backup-\d{8}-\d{4}\.dump$/.test(f))
    .sort()
    .reverse();
}
