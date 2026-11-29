/**
 * Creates the first administrator: `npm run create-admin`.
 * Asks for name, e-mail and password in the terminal (the password is not echoed).
 */
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { z } from "zod";
import { emailSchema, passwordSchema } from "../lib/schemas/auth";

try {
  process.loadEnvFile(".env.local");
} catch {
  // variables may already be in the environment
}

async function ask(question: string, hidden = false): Promise<string> {
  let muted = false;
  const output = new Writable({
    write(chunk, _encoding, callback) {
      if (!muted) process.stdout.write(chunk);
      callback();
    },
  });
  const rl = createInterface({ input: process.stdin, output, terminal: true });
  process.stdout.write(question);
  muted = hidden;
  const answer = await rl.question("");
  muted = false;
  rl.close();
  if (hidden) process.stdout.write("\n");
  return answer;
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL não está definida. Preencha o .env.local.");
  }
  // Imported after the environment is loaded: the pool reads DATABASE_URL on creation.
  const { db } = await import("../db");
  const { createCredentialUser, EmailTakenError } = await import("../server/users");

  const name = z
    .string()
    .trim()
    .min(2)
    .max(80)
    .parse(await ask("Nome: "));
  const email = emailSchema.parse(await ask("E-mail: "));
  const password = passwordSchema.parse(await ask("Senha (mín. 8 caracteres): ", true));
  const again = await ask("Repita a senha: ", true);
  if (password !== again) throw new Error("As senhas não conferem.");

  try {
    await db.transaction((tx) =>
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
