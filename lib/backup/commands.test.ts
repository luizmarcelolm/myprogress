import { describe, expect, it } from "vitest";
import {
  backupFileName,
  describeDatabase,
  dumpArgs,
  isRestoreConfirmed,
  restoreArgs,
  sortBackups,
} from "./commands";

describe("backup and restore commands", () => {
  it("names the file with the São Paulo date and time", () => {
    expect(backupFileName(new Date("2026-03-02T10:15:00Z"))).toBe("backup-20260302-0715.dump");
    expect(backupFileName(new Date("2026-03-02T01:05:00Z"))).toBe("backup-20260301-2205.dump");
  });

  it("dumps the whole database to the file, and restores by replacing it", () => {
    const url = "postgresql://u:p@host.neon.tech/db?sslmode=require";
    expect(dumpArgs(url, "backups/a.dump")).toEqual([
      "--format=custom",
      "--no-owner",
      "--no-privileges",
      "--file",
      "backups/a.dump",
      url,
    ]);
    expect(restoreArgs(url, "backups/a.dump")).toContain("--clean");
    expect(restoreArgs(url, "backups/a.dump").at(-1)).toBe("backups/a.dump");
  });

  it("asks for the exact word before restoring", () => {
    expect(isRestoreConfirmed("RESTAURAR")).toBe(true);
    expect(isRestoreConfirmed("  RESTAURAR \n")).toBe(true);
    expect(isRestoreConfirmed("restaurar")).toBe(false);
    expect(isRestoreConfirmed("sim")).toBe(false);
    expect(isRestoreConfirmed("")).toBe(false);
  });

  it("shows where it is going without the password", () => {
    const shown = describeDatabase(
      "postgresql://user:secret@ep-cool-123.neon.tech/neondb?sslmode=require",
    );
    expect(shown).toBe("ep-cool-123.neon.tech/neondb");
    expect(shown).not.toContain("secret");
  });

  it("lists only this app's backups, newest first", () => {
    expect(
      sortBackups([
        "notes.txt",
        "backup-20260101-0900.dump",
        "backup-20260301-0900.dump",
        "backup-bad.dump",
      ]),
    ).toEqual(["backup-20260301-0900.dump", "backup-20260101-0900.dump"]);
  });
});
