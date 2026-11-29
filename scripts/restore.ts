/**
 * Restores a backup made by `npm run backup`: `npm run restore [arquivo]`.
 * It REPLACES what is in the database, so it asks you to type RESTAURAR first.
 * Uses pg_restore (PostgreSQL client tools) and the DATABASE_URL of .env.local.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import path from "node:path";
import {
  RESTORE_WORD,
  describeDatabase,
  isRestoreConfirmed,
  restoreArgs,
  sortBackups,
} from "../lib/backup/commands";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL não está definida. Preencha o .env.local.");

  const check = spawnSync("pg_restore", ["--version"], { encoding: "utf8" });
  if (check.error || check.status !== 0) {
    throw new Error(
      "pg_restore não foi encontrado. Instale as ferramentas de cliente do PostgreSQL.",
    );
  }

  const dir = path.join(process.cwd(), "backups");
  const available = existsSync(dir) ? sortBackups(readdirSync(dir)) : [];
  const argument = process.argv[2];
  const file = argument
    ? path.resolve(argument)
    : available[0]
      ? path.join(dir, available[0])
      : null;
  if (!file || !existsSync(file)) throw new Error("Nenhum backup encontrado na pasta backups/.");

  console.log(`Arquivo: ${path.relative(process.cwd(), file)}`);
  console.log(`Banco que será SUBSTITUÍDO: ${describeDatabase(url)}`);
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(`Para continuar, digite ${RESTORE_WORD}: `);
  rl.close();
  if (!isRestoreConfirmed(answer)) {
    console.log("Cancelado. Nada foi alterado.");
    return;
  }
  const result = spawnSync("pg_restore", restoreArgs(url, file), {
    stdio: ["ignore", "inherit", "inherit"],
  });
  if (result.status !== 0)
    throw new Error("A restauração terminou com avisos ou erros. Veja acima.");
  console.log("Restauração concluída.");
}

main().then(
  () => process.exit(0),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : "Erro inesperado.");
    process.exit(1);
  },
);
