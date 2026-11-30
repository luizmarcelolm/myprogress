import { expect, test, type Page } from "@playwright/test";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { passkey, user } from "@/db/schema";
import { BASE_URL } from "./config";
import { freshPage, loginAndWait, logout, seedUser, uniqueEmail } from "./helpers";

/**
 * A phone with a fingerprint sensor that always says "it is you": Chromium's virtual WebAuthn
 * authenticator (internal transport, resident keys, user verification).
 */
async function addFingerprintSensor(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
}

const passkeysOf = (userId: string) =>
  db.select({ id: passkey.id }).from(passkey).where(eq(passkey.userId, userId));

/** Signs in with the password, turns the fingerprint on in Perfil > Digital. */
async function enableFingerprint(page: Page, email: string) {
  await addFingerprintSensor(page);
  await loginAndWait(page, email);
  await page.getByRole("link", { name: "Perfil" }).click();
  await page.getByRole("link", { name: "Desbloqueio por digital" }).click();
  await expect(page.getByRole("heading", { name: "Digital" })).toBeVisible();
  await page.getByRole("button", { name: "Ativar digital neste celular" }).click();
  await expect(page.getByText("Digital ativada.")).toBeVisible();
}

test.describe("desbloqueio por digital", () => {
  test("a tela de login mostra e-mail e senha em cima e a digital embaixo", async ({ browser }) => {
    const page = await freshPage(browser);
    await page.goto("/login");
    const enter = page.getByRole("button", { name: "Entrar", exact: true });
    const fingerprint = page.getByRole("button", { name: "Entrar com digital" });
    await expect(fingerprint).toBeVisible();
    const [top, below] = await Promise.all([enter.boundingBox(), fingerprint.boundingBox()]);
    expect(top && below && below.y > top.y + top.height).toBe(true);
    expect(below?.height).toBeGreaterThanOrEqual(48);
    // The password login is still the main way in.
    await expect(page.getByLabel("E-mail")).toBeVisible();
    await expect(page.getByLabel("Senha", { exact: true })).toBeVisible();
  });

  test("ativa a digital no Perfil e entra com ela, sem senha", async ({ browser }) => {
    const email = uniqueEmail("finger");
    const userId = await seedUser(email);
    const page = await freshPage(browser);
    await enableFingerprint(page, email);

    await expect(page.getByTestId("passkey-list")).toContainText("Digital cadastrada em");
    await expect.poll(async () => (await passkeysOf(userId)).length).toBe(1);

    await page.getByRole("link", { name: "Perfil" }).click();
    await page.getByRole("button", { name: "Sair" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.getByRole("button", { name: "Entrar com digital" }).click();
    await expect(page).toHaveURL(/\/hoje$/);
    await expect(page.getByTestId("today-header")).toBeVisible();
  });

  test("com a digital ativada, o e-mail e a senha continuam entrando", async ({ browser }) => {
    const email = uniqueEmail("fingerpass");
    await seedUser(email);
    const page = await freshPage(browser);
    await enableFingerprint(page, email);
    await logout(page);
    await loginAndWait(page, email);
  });

  test("sem a digital ativada neste celular, o toque mostra um aviso direto para ativar no Perfil", async ({
    browser,
  }) => {
    const page = await freshPage(browser);
    await page.goto("/login");
    await page.getByRole("button", { name: "Entrar com digital" }).click();

    const notice = page.getByRole("dialog", { name: "Ative a digital primeiro" });
    await expect(notice).toBeVisible();
    await expect(notice).toContainText("Este celular ainda não tem a digital ativada");
    await expect(notice).toContainText("Perfil › Desbloqueio por digital");
    // Big buttons, and no phone prompt and no error behind the notice.
    for (const name of ["Entendi", "Já ativei, tentar assim mesmo"]) {
      const box = await notice.getByRole("button", { name }).boundingBox();
      expect(box?.height, name).toBeGreaterThanOrEqual(48);
    }
    await expect(page.locator("form").getByRole("alert")).toHaveCount(0);
    await expect(page).toHaveURL(/\/login$/);

    await notice.getByRole("button", { name: "Entendi" }).click();
    await expect(notice).toHaveCount(0);
    await page.getByRole("button", { name: "Entrar com digital" }).click();
    await expect(notice).toBeVisible();
    await page.keyboard.press("Escape"); // Esc also closes it
    await expect(notice).toHaveCount(0);
  });

  test('se a marca do celular se perdeu mas a digital existe, "tentar assim mesmo" entra e a marca volta', async ({
    browser,
  }) => {
    const email = uniqueEmail("fingermark");
    await seedUser(email);
    const page = await freshPage(browser);
    await enableFingerprint(page, email);
    await logout(page);

    // Browser data was cleared: the mark is gone, the phone still holds the key.
    await page.evaluate(() => localStorage.removeItem("myprogress:passkey-on-this-phone"));
    await page.reload();
    await page.getByRole("button", { name: "Entrar com digital" }).click();
    await page.getByRole("button", { name: "Já ativei, tentar assim mesmo" }).click();
    await expect(page).toHaveURL(/\/hoje$/);

    // Remembered again: the next time goes straight to the phone, with no notice.
    await logout(page);
    await page.getByRole("button", { name: "Entrar com digital" }).click();
    await expect(page).toHaveURL(/\/hoje$/);
  });

  test("usuário bloqueado não entra nem com a digital", async ({ browser }) => {
    const email = uniqueEmail("blockedfinger");
    const userId = await seedUser(email);
    const page = await freshPage(browser);
    await enableFingerprint(page, email);
    await logout(page);

    await db.update(user).set({ status: "blocked" }).where(eq(user.id, userId));
    await page.getByRole("button", { name: "Entrar com digital" }).click();
    await expect(page.locator("form").getByRole("alert")).toContainText(
      "Não deu para entrar com a digital",
    );
    // The message does not say that the account is blocked.
    await expect(page.locator("form").getByRole("alert")).not.toContainText(/bloquead/i);
    await page.goto("/hoje");
    await expect(page).toHaveURL(/\/login$/);

    await db.update(user).set({ status: "active" }).where(eq(user.id, userId));
    await page.getByRole("button", { name: "Entrar com digital" }).click();
    await expect(page).toHaveURL(/\/hoje$/);
  });

  test("remover a digital pede confirmação e depois ela não entra mais", async ({ browser }) => {
    const email = uniqueEmail("removefinger");
    const userId = await seedUser(email);
    const page = await freshPage(browser);
    await enableFingerprint(page, email);

    const list = page.getByTestId("passkey-list");
    await list.getByRole("button", { name: "Remover" }).click();
    await expect(page.getByText("Remover esta digital?")).toBeVisible();
    await page.getByRole("button", { name: "Cancelar" }).click(); // changed my mind
    await expect.poll(async () => (await passkeysOf(userId)).length).toBe(1);

    await list.getByRole("button", { name: "Remover" }).click();
    await page.getByRole("button", { name: "Remover", exact: true }).first().click();
    await expect(page.getByText("Digital removida.")).toBeVisible();
    await expect(page.getByTestId("passkey-empty")).toBeVisible();
    await expect.poll(async () => (await passkeysOf(userId)).length).toBe(0);

    // No key left: the login explains how to activate it again instead of asking the phone.
    await logout(page);
    await page.getByRole("button", { name: "Entrar com digital" }).click();
    await expect(page.getByRole("dialog", { name: "Ative a digital primeiro" })).toBeVisible();
    // Trying anyway: the phone still holds the key, but the server no longer knows it.
    await page.getByRole("button", { name: "Já ativei, tentar assim mesmo" }).click();
    await expect(page.locator("form").getByRole("alert")).toContainText(
      "Não deu para entrar com a digital",
    );
    await expect(page).toHaveURL(/\/login$/);
  });

  test("uma pessoa não vê nem remove a digital de outra", async ({ browser }) => {
    const a = uniqueEmail("finger-a");
    const b = uniqueEmail("finger-b");
    const idA = await seedUser(a);
    await seedUser(b);
    const pageA = await freshPage(browser);
    await enableFingerprint(pageA, a);
    const [keyA] = await passkeysOf(idA);
    expect(keyA).toBeDefined();

    const pageB = await freshPage(browser);
    await loginAndWait(pageB, b);
    await pageB.goto("/perfil/digital");
    await expect(pageB.getByTestId("passkey-empty")).toBeVisible(); // nothing of A's

    // Direct call to the server with A's key id, signed in as B.
    const response = await pageB.request.post("/api/auth/passkey/delete-passkey", {
      data: { id: keyA?.id },
      headers: { origin: BASE_URL },
    });
    expect(response.ok()).toBe(false);
    expect(await passkeysOf(idA)).toHaveLength(1);

    // And B cannot list A's keys through the API either.
    const listed = await pageB.request.get("/api/auth/passkey/list-user-passkeys");
    expect(JSON.stringify(await listed.json())).not.toContain(keyA?.id ?? "never");
  });

  test("visitante sem sessão não cadastra digital", async ({ browser }) => {
    const page = await freshPage(browser);
    await page.goto("/login");
    const response = await page.request.get("/api/auth/passkey/generate-register-options", {
      headers: { origin: BASE_URL },
    });
    expect(response.status()).toBeGreaterThanOrEqual(400);
    await page.goto("/perfil/digital");
    await expect(page).toHaveURL(/\/login$/);
  });
});
