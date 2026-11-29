import { devices, expect, type Browser, type Page } from "@playwright/test";
import { like } from "drizzle-orm";
import { db } from "@/db";
import { BASE_URL } from "./config";
import { invite, user } from "@/db/schema";
import { generateInviteToken, hashInviteToken } from "@/lib/invite/token";
import { createCredentialUser } from "@/server/users";

export const E2E_PASSWORD = "senha-e2e-12345";
export const E2E_DOMAIN = "@example.test";

let counter = 0;
export function uniqueEmail(prefix: string): string {
  counter += 1;
  return `e2e-${prefix}-${Date.now()}-${counter}${E2E_DOMAIN}`;
}

export function adminEmail(): string {
  const email = process.env.E2E_ADMIN_EMAIL;
  if (!email) throw new Error("global setup did not run");
  return email;
}

export async function seedUser(email: string, role: "admin" | "user" = "user") {
  await db.transaction((tx) =>
    createCredentialUser(tx, { name: "Pessoa E2E", email, password: E2E_PASSWORD, role }),
  );
}

export async function cleanupE2eData() {
  await db.delete(user).where(like(user.email, `e2e-%${E2E_DOMAIN}`));
}

/** Inserts an invite directly, so tests can build states the UI cannot (e.g. expired). */
export async function seedInvite(createdByEmail: string, opts: { hoursAgo: number }) {
  const [creator] = await db.query.user.findMany({
    where: (u, { eq }) => eq(u.email, createdByEmail),
    limit: 1,
  });
  if (!creator) throw new Error("creator not found");
  const token = generateInviteToken();
  const createdAt = new Date(Date.now() - opts.hoursAgo * 3600_000);
  await db.insert(invite).values({
    id: crypto.randomUUID(),
    tokenHash: hashInviteToken(token),
    createdBy: creator.id,
    createdAt,
    expiresAt: new Date(createdAt.getTime() + 24 * 3600_000),
  });
  return token;
}

export async function login(page: Page, email: string, password = E2E_PASSWORD) {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
}

export async function loginAndWait(page: Page, email: string) {
  await login(page, email);
  await expect(page).toHaveURL(/\/hoje$/);
}

export async function logout(page: Page) {
  await page.getByRole("link", { name: "Perfil" }).click();
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/login$/);
}

/** Creates an invite through the Administração screen and returns its link. */
export async function createInviteViaUi(page: Page): Promise<string> {
  await page.goto("/perfil/administracao");
  await page.getByRole("button", { name: "Gerar convite" }).click();
  const link = await page.getByTestId("invite-link").inputValue();
  expect(link).toContain("/convite/");
  return link;
}

/** Same phone profile as the configured project, for extra browser contexts (one per person). */
export const phoneContext = {
  ...devices["Pixel 7"],
  baseURL: BASE_URL,
  locale: "pt-BR",
};

export async function freshPage(browser: Browser): Promise<Page> {
  return (await browser.newContext(phoneContext)).newPage();
}

export async function newAdminPage(browser: Browser): Promise<Page> {
  const page = await freshPage(browser);
  await loginAndWait(page, adminEmail());
  return page;
}

export const INVALID_INVITE = "Convite inválido ou expirado. Peça um novo ao administrador.";
