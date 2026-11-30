import { expect, test } from "@playwright/test";
import { OWNER_MENU, seedMenu } from "./diet-helpers";
import { freshPage, loginAndWait, openMenuTab, seedUser, uniqueEmail } from "./helpers";

test.describe("confirmação ao tocar em Voltar", () => {
  test("na tela Hoje pergunta antes de fechar o app; Ficar e Esc mantêm a pessoa aqui", async ({
    browser,
  }) => {
    const email = uniqueEmail("back-today");
    const userId = await seedUser(email);
    await seedMenu(userId, OWNER_MENU);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await expect(
      page.getByTestId("today-breakfast").getByRole("button", { name: /Pendente/ }),
    ).toBeEnabled();

    await page.goBack();
    const dialog = page.getByRole("dialog", { name: "Fechar o My Progress?" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Fechar o app" })).toBeVisible();
    await dialog.getByRole("button", { name: "Ficar" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page).toHaveURL(/\/hoje$/);

    // It asks every time, and Esc also means "stay".
    await page.goBack();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(page).toHaveURL(/\/hoje$/);
  });

  test("ao registrar o cardápio, Voltar pergunta; Ficar guarda o que foi digitado e Voltar volta ao Plano", async ({
    browser,
  }) => {
    const email = uniqueEmail("back-menu");
    const userId = await seedUser(email);
    await seedMenu(userId, OWNER_MENU);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await page.getByRole("link", { name: "Plano", exact: true }).click();
    await openMenuTab(page);
    await page.getByRole("link", { name: "Refazer meu cardápio" }).click();
    await expect(page.getByText("Refeição 1 de 4")).toBeVisible();
    const items = await page.getByTestId("menu-item").count();
    expect(items).toBeGreaterThan(0);

    await page.goBack();
    const dialog = page.getByRole("dialog", { name: "Voltar sem salvar?" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Ficar" }).click();
    await expect(page).toHaveURL(/\/plano\/cardapio$/);
    await expect(page.getByTestId("menu-item")).toHaveCount(items); // nothing was lost

    await page.goBack();
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Voltar", exact: true }).click();
    await expect(page).toHaveURL(/\/plano\?aba=cardapio$/);
  });

  test('em Editar dados, Voltar pergunta com "Ficar" e "Voltar" (nunca "Sair", que parece fechar o app)', async ({
    browser,
  }) => {
    const email = uniqueEmail("back-edit");
    await seedUser(email);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await page.getByRole("link", { name: "Perfil" }).click();
    await page.getByRole("link", { name: "Editar dados" }).click();
    await expect(page).toHaveURL(/\/perfil\/dados$/);
    await expect(page.getByRole("button", { name: "Salvar" })).toBeEnabled(); // the screen is ready

    await page.goBack();
    const dialog = page.getByRole("dialog", { name: "Voltar sem salvar?" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("só vale depois de tocar em Salvar");
    await expect(dialog.getByRole("button")).toHaveText(["Ficar", "Voltar"]);
    await dialog.getByRole("button", { name: "Ficar" }).click();
    await expect(page).toHaveURL(/\/perfil\/dados$/);

    await page.goBack();
    await dialog.getByRole("button", { name: "Voltar", exact: true }).click();
    await expect(page).toHaveURL(/\/perfil$/);
  });

  test("em Equipamentos da academia a pergunta também é Ficar ou Voltar", async ({ browser }) => {
    const email = uniqueEmail("back-gym");
    await seedUser(email);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await page.getByRole("link", { name: "Perfil" }).click();
    await page.getByRole("link", { name: "Equipamentos da academia" }).click();
    await expect(page.getByRole("button", { name: "Salvar equipamentos" })).toBeEnabled(); // ready
    await page.goBack();
    const dialog = page.getByRole("dialog", { name: "Voltar sem salvar?" });
    await expect(dialog.getByRole("button")).toHaveText(["Ficar", "Voltar"]);
    await dialog.getByRole("button", { name: "Voltar", exact: true }).click();
    await expect(page).toHaveURL(/\/perfil$/);
  });
});
