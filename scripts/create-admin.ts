/**
 * Creates the first administrator: `npm run create-admin`.
 * Asks for name, e-mail and password in the terminal (the password is not echoed).
 * Environment comes from `--env-file=.env.local` (see package.json).
 */
import { createInterface } from "node:readline/promises";
import { z } from "zod";
import { emailSchema, passwordSchema } from "../lib/schemas/auth";

async function ask(question: string): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(question);
  rl.close();
  return answer;
}

/** Reads a line without echoing it (raw mode), so the password never appears on screen. */
function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    process.stdout.write(question);
    let value = "";
    stdin.setRawMode?.(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === "\r" || char === "\n") {
          stdin.setRawMode?.(false);
          stdin.pause();
          stdin.off("data", onData);
          process.stdout.write("\n");
          resolve(value);
          return;
        }
        if (char === "\u0003") process.exit(130); // Ctrl+C
        if (char === "\u007f" || char === "\b") value = value.slice(0, -1);
        else value += char;
      }
    };
    stdin.on("data", onData);
  });
}

async function main() {
  console.log("Criação do administrador");
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL não está definida. Preencha o .env.local.");
  }
  // Imported after the environment check: the pool reads DATABASE_URL on creation.
  const { dbTx } = await import("../db");
  const { createCredentialUser, EmailTakenError } = await import("../server/users");

  const name = z
    .string()
    .trim()
    .min(2)
    .max(80)
    .parse(await ask("Nome: "));
  const email = emailSchema.parse(await ask("E-mail: "));
  const password = passwordSchema.parse(await askHidden("Senha (mín. 8 caracteres): "));
  const again = await askHidden("Repita a senha: ");
  if (password !== again) throw new Error("As senhas não conferem.");

  try {
    await dbTx.transaction((tx) =>
      createCredentialUser(tx, { name, email, password, role: "admin" }),
    );
  } catch (error) {
    if (error instanceof EmailTakenError) throw new Error("Já existe um usuário com esse e-mail.");
    throw error;
  }
  console.log(`Administrador ${email} criado.`);
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Erro inesperado.");
    process.exit(1);
  });
