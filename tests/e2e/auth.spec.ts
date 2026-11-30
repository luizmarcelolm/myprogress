import { expect, test, type Page } from "@playwright/test";
import {
  E2E_PASSWORD,
  INVALID_INVITE,
  adminEmail,
  createInviteViaUi,
  fillSetupUntilGoal,
  finishSetup,
  freshPage,
  login,
  loginAndWait,
  logout,
  newAdminPage,
  seedInvite,
  seedUser,
  uniqueEmail,
} from "./helpers";

async function register(page: Page, link: string, email: string) {
  await page.goto(link);
  await page.getByLabel("Nome").fill("Amigo E2E");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel(/^Senha/).fill(E2E_PASSWORD);
  await page.getByRole("button", { name: "Criar conta" }).click();
}

test.describe("convite, entrada e saída", () => {
  test("cria conta pelo link, sai e entra de novo; o link não serve duas vezes", async ({
    browser,
  }) => {
    const admin = await newAdminPage(browser);
    const link = await createInviteViaUi(admin);

    const friend = await freshPage(browser);
    const email = uniqueEmail("friend");
    await register(friend, link, email);
    // A new account starts with the first-time setup.
    await expect(friend).toHaveURL(/\/configuracao$/);
    await fillSetupUntilGoal(friend);
    await friend.getByRole("button", { name: "Concordo" }).click();
    await finishSetup(friend);
    await expect(friend.getByRole("navigation", { name: "Principal" })).toBeVisible();

    await logout(friend);
    await loginAndWait(friend, email);

    const reuse = await freshPage(browser);
    await reuse.goto(link);
    await expect(reuse.getByText(INVALID_INVITE)).toBeVisible();
  });

  test("telas vazias com as quatro abas", async ({ browser }) => {
    const page = await newAdminPage(browser);
    for (const tab of ["Hoje", "Progresso", "Plano", "Perfil"]) {
      await expect(page.getByRole("link", { name: tab, exact: true })).toBeVisible();
    }
  });

  test("o olhinho mostra e esconde a senha", async ({ page }) => {
    await page.goto("/login");
    const password = page.getByLabel("Senha", { exact: true });
    await password.fill("abc12345");
    await expect(password).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Mostrar senha" }).click();
    await expect(password).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Ocultar senha" }).click();
    await expect(password).toHaveAttribute("type", "password");
  });

  test("visitante sem sessão é levado ao login", async ({ page }) => {
    await page.goto("/hoje");
    await expect(page).toHaveURL(/\/login$/);
  });
});

test.describe("cadastro recusado", () => {
  test("link inexistente ou malformado", async ({ page }) => {
    await page.goto(`/convite/${"a".repeat(43)}`);
    await expect(page.getByText(INVALID_INVITE)).toBeVisible();
    await page.goto("/convite/abc");
    await expect(page.getByText(INVALID_INVITE)).toBeVisible();
  });

  test("a rota de cadastro aberto da biblioteca está fechada", async ({ request }) => {
    const email = uniqueEmail("sneaky");
    const res = await request.post("/api/auth/sign-up/email", {
      data: { email, password: E2E_PASSWORD, name: "Sem convite" },
    });
    expect(res.ok()).toBe(false);
  });

  test("convite com mais de 24 horas", async ({ page }) => {
    const token = await seedInvite(adminEmail(), { hoursAgo: 25 });
    await page.goto(`/convite/${token}`);
    await expect(page.getByText(INVALID_INVITE)).toBeVisible();
  });

  test("convite cancelado", async ({ browser }) => {
    const admin = await newAdminPage(browser);
    const link = await createInviteViaUi(admin);
    await admin.reload();
    await admin.getByRole("button", { name: "Cancelar" }).first().click();

    const visitor = await freshPage(browser);
    await visitor.goto(link);
    await expect(visitor.getByText(INVALID_INVITE)).toBeVisible();
  });

  test("o envio direto do formulário com convite vencido também é recusado", async ({
    browser,
  }) => {
    // The page hides the form, but the server action must refuse on its own.
    const admin = await newAdminPage(browser);
    const link = await createInviteViaUi(admin);
    const page = await freshPage(browser);
    await page.goto(link);
    await page.getByLabel("Nome").fill("Corrida");
    await page.getByLabel("E-mail").fill(uniqueEmail("race"));
    await page.getByLabel(/^Senha/).fill(E2E_PASSWORD);
    // The admin cancels while the form is open.
    await admin.reload();
    const cancel = admin.getByRole("button", { name: "Cancelar" });
    const before = await cancel.count();
    await cancel.first().click();
    await expect(cancel).toHaveCount(before - 1); // the cancellation reached the server
    await page.getByRole("button", { name: "Criar conta" }).click();
    await expect(page.getByText(INVALID_INVITE)).toBeVisible();
    await expect(page).toHaveURL(/\/convite\//);
  });
});

test.describe("usuário bloqueado", () => {
  test("não entra; volta a entrar ao ser desbloqueado; sessão aberta cai ao bloquear", async ({
    browser,
  }) => {
    const email = uniqueEmail("blocked");
    await seedUser(email);
    const admin = await newAdminPage(browser);
    const person = await freshPage(browser);
    await loginAndWait(person, email);

    await admin.goto("/perfil/administracao");
    const row = admin.getByTestId(`user-${email}`);
    await admin.getByLabel(`Selecionar ${email}`).check();
    await admin.getByRole("button", { name: "Bloquear", exact: true }).click();
    await expect(row.getByText("(bloqueado)")).toBeVisible();

    await person.goto("/hoje");
    await expect(person).toHaveURL(/\/login$/);

    const attempt = await freshPage(browser);
    await login(attempt, email);
    await expect(attempt.getByText("E-mail ou senha incorretos")).toBeVisible();
    await expect(attempt).toHaveURL(/\/login$/);

    await admin.getByLabel(`Selecionar ${email}`).check();
    await admin.getByRole("button", { name: "Desbloquear", exact: true }).click();
    await expect(row.getByText("(bloqueado)")).toHaveCount(0);
    await loginAndWait(attempt, email);
  });

  test("a busca filtra por nome ou e-mail, sem acento, e a ação só vale para quem aparece", async ({
    browser,
  }) => {
    const mine = uniqueEmail("search-a");
    const other = uniqueEmail("search-b");
    await seedUser(mine);
    await seedUser(other);
    const admin = await newAdminPage(browser);
    await admin.goto("/perfil/administracao");
    const search = admin.getByLabel("Buscar por nome ou e-mail");

    await admin.getByLabel(`Selecionar ${other}`).check();
    await search.fill(mine.toUpperCase());
    await expect(admin.getByTestId(`user-${mine}`)).toBeVisible();
    await expect(admin.getByTestId(`user-${other}`)).toHaveCount(0);
    // The person hidden by the search is not part of the action.
    await expect(admin.getByText("Marque uma ou mais pessoas")).toBeVisible();

    await search.fill("zzzz-ninguem");
    await expect(admin.getByTestId("no-users")).toBeVisible();
    await search.fill("");
    await expect(admin.getByTestId(`user-${other}`)).toBeVisible();
  });

  test("o administrador exclui um usuário, com confirmação", async ({ browser }) => {
    const email = uniqueEmail("delete");
    await seedUser(email);
    const admin = await newAdminPage(browser);
    await admin.goto("/perfil/administracao");
    await admin.getByLabel(`Selecionar ${email}`).check();
    await admin.getByRole("button", { name: "Excluir", exact: true }).click();
    await admin.getByRole("button", { name: "Confirmar exclusão" }).click();
    await expect(admin.getByTestId(`user-${email}`)).toHaveCount(0);

    const attempt = await freshPage(browser);
    await login(attempt, email);
    await expect(attempt.getByText("E-mail ou senha incorretos")).toBeVisible();
  });
});

test.describe("Administração só para o administrador", () => {
  test("usuário comum não vê o item nem acessa a página", async ({ browser }) => {
    const email = uniqueEmail("plain");
    await seedUser(email);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await page.getByRole("link", { name: "Perfil" }).click();
    await expect(page.getByRole("heading", { name: "Perfil" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Administração" })).toHaveCount(0);

    const response = await page.goto("/perfil/administracao");
    expect(response?.status()).toBe(404);
  });

  test("administrador vê o item e a página", async ({ browser }) => {
    const page = await newAdminPage(browser);
    await page.getByRole("link", { name: "Perfil" }).click();
    await page.getByRole("link", { name: "Administração" }).click();
    await expect(page.getByRole("heading", { name: "Administração" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Gerar convite" })).toBeVisible();
  });
});
