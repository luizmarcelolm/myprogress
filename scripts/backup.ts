/**
 * Full copy of the database on this computer: `npm run backup`.
 * Uses pg_dump (PostgreSQL client tools) and the DATABASE_URL of .env.local. The file goes to
 * backups/, which is in .gitignore and never reaches GitHub.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { backupFileName, describeDatabase, dumpArgs } from "../lib/backup/commands";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL não está definida. Preencha o .env.local.");
  process.exit(1);
}

const check = spawnSync("pg_dump", ["--version"], { encoding: "utf8" });
if (check.error || check.status !== 0) {
  console.error(
    "pg_dump não foi encontrado. Instale as ferramentas de cliente do PostgreSQL (versão igual ou\n" +
      "maior que a do banco no Neon) e tente de novo. Enquanto isso, use o botão\n" +
      "'Baixar backup' na Administração.",
  );
  process.exit(1);
}

const dir = path.join(process.cwd(), "backups");
mkdirSync(dir, { recursive: true });
const file = path.join(dir, backupFileName());
console.log(`Copiando ${describeDatabase(url)} para ${path.relative(process.cwd(), file)} ...`);

const result = spawnSync("pg_dump", dumpArgs(url, file), {
  stdio: ["ignore", "inherit", "inherit"],
});
if (result.status !== 0) {
  console.error("O backup falhou. Veja a mensagem acima.");
  process.exit(result.status ?? 1);
}
console.log("Backup pronto.");
