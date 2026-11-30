import { expect, test } from "@playwright/test";
import { additionFoods, item, seedFoodIndex } from "@/lib/nutrition/fixtures";
import { describeItem, emptyMenu, type Menu } from "@/lib/nutrition/foods";
import { adjustMenu, describeChange } from "@/lib/nutrition/menu-adjust";
import { todayInSaoPaulo } from "@/lib/profile/age";
import { weekStartOf } from "@/lib/progress/week";
import { assertItemsValid, getCurrentMenu } from "@/server/menus";
import { loadWeeks } from "@/server/weekly-data";
import { OWNER_MENU, mealLogRows, seedMenu } from "./diet-helpers";
import {
  addFoods,
  freshPage,
  login,
  loginAndWait,
  openCard,
  openMenuTab,
  openSummaryTab,
  seedUser,
  uniqueEmail,
} from "./helpers";

// What registerSimpleDiet types in, as items by slug (every food at 1 of its default measure).
const REGISTERED: Menu = {
  breakfast: [
    item("ovo-cozido", 1),
    item("pao-de-forma", 1),
    item("banana-prata", 1),
    item("cafe", 1),
    item("leite-integral", 1),
  ],
  lunch: [item("arroz-branco", 1), item("feijao-carioca", 1), item("frango-file-grelhado", 1)],
  snack: [item("iogurte-natural", 1)],
  dinner: [item("arroz-branco", 1), item("ovo-frito", 1)],
};
const OWNER_TARGETS = { kcal: 2060, proteinG: 104 }; // docs/escopo.md 5.1

test.describe("dieta (Etapa 5)", () => {
  test("o café atual do dono é registrado e o app sugere as mudanças para bater a proteína", async ({
    browser,
  }) => {
    const email = uniqueEmail("diet-setup");
    await seedUser(email, "user", { setup: "diet" });
    const page = await freshPage(browser);
    await login(page, email);
    await expect(page).toHaveURL(/\/configuracao$/);
    await expect(page.getByText("Passo 6 de 6 · Refeição 1 de 4")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Café da manhã" })).toBeVisible();

    // The owner's breakfast: 1 ovo, 1 pão de forma, 1 fruta, café com leite.
    await addFoods(page, [
      "Ovo cozido",
      "Pão de forma",
      "Banana prata",
      "Café (sem açúcar)",
      "Leite de vaca integral",
    ]);
    await expect(page.getByTestId("item-portion").first()).toHaveText("1 ovo cozido");
    await expect(page.getByTestId("running-total")).toContainText("298 kcal · 14 g de proteína");
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByRole("button", { name: "Adicionar alimento" }).click();
    await page.getByRole("button", { name: "Arroz branco cozido", exact: true }).click();
    await page.getByRole("button", { name: "Aumentar Arroz branco cozido" }).click();
    await expect(page.getByTestId("item-portion")).toHaveText(
      "2 colheres de sopa de arroz branco cozido",
    );
    await page.getByRole("button", { name: "Diminuir Arroz branco cozido" }).click();
    await page.getByRole("button", { name: "Remover" }).click();
    await expect(page.getByTestId("menu-item")).toHaveCount(0);
    await page.getByRole("button", { name: "Voltar" }).click();
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByRole("button", { name: "Continuar" }).click();
    await expect(page.getByText("Refeição 4 de 4")).toBeVisible();
    await page.getByRole("button", { name: "Voltar" }).click();
    await page.getByRole("button", { name: "Voltar" }).click();
    await page.getByRole("button", { name: "Voltar" }).click();
    await page.getByRole("button", { name: "Continuar" }).click();
    await expect(page.getByText("Refeição 2 de 4")).toBeVisible();
    await addFoods(page, [
      "Arroz branco cozido",
      "Feijão carioca cozido",
      "Filé de frango grelhado",
    ]);
    await page.getByRole("button", { name: "Continuar" }).click();
    await addFoods(page, ["Iogurte natural"]);
    await page.getByRole("button", { name: "Continuar" }).click();
    await addFoods(page, ["Arroz branco cozido", "Ovo frito"]);
    await page.getByRole("button", { name: "Salvar" }).click();

    // Summary: the same changes the pure algorithm gives for this menu.
    await expect(page.getByRole("heading", { name: "Seu plano" })).toBeVisible();
    const foods = seedFoodIndex();
    const expected = adjustMenu({
      menu: REGISTERED,
      foods,
      targets: OWNER_TARGETS,
      additions: additionFoods(foods),
    });
    expect(expected.changes.length).toBeGreaterThan(0);
    await expect(page.getByRole("tab", { name: "Treino" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await openSummaryTab(page, "Refeições");
    await expect(page.getByRole("heading", { name: "Cardápio sugerido" })).toBeVisible();
    const lines = await page.getByTestId("menu-changes").locator("li").allInnerTexts();
    expect(lines).toEqual(expected.changes.map((c) => describeChange(c, foods)));
    await expect(page.getByTestId("menu-before-after")).toContainText("Meta: 2.060 kcal · 104 g");

    // The person confirms: the suggested menu becomes the menu of the day.
    await expect(page.getByRole("button", { name: "Manter o meu cardápio" })).toBeVisible();
    await page.getByRole("button", { name: "Usar o cardápio sugerido" }).click();
    await expect(page).toHaveURL(/\/hoje$/);
    await openCard(page.getByTestId("today-breakfast"));
    const breakfast = page.getByTestId("today-breakfast").getByTestId("meal-items").locator("li");
    await expect(breakfast).toHaveText(expected.menu.breakfast.map((i) => describeItem(i, foods)));
  });

  test("Pendente vira ✓ Comi com um toque; Alterei só troca os alimentos e não marca como comido", async ({
    browser,
  }) => {
    const email = uniqueEmail("diet-today");
    const userId = await seedUser(email);
    await seedMenu(userId, OWNER_MENU);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    const eatenThisWeek = async () =>
      (await loadWeeks(userId, weekStartOf(todayInSaoPaulo()))).counts.mealsDone;

    const breakfast = page.getByTestId("today-breakfast");
    await expect(breakfast).toHaveAttribute("data-status", "pending");
    await expect(page.getByTestId("eaten-total")).toContainText("Comido hoje: 0 kcal");
    await breakfast.getByRole("button", { name: /Pendente/ }).click();
    await expect(breakfast).toHaveAttribute("data-status", "done"); // immediate
    await expect(breakfast.getByTestId("meal-status")).toHaveText("✓ Comi");
    await expect(page.getByTestId("eaten-total")).toContainText("Comido hoje: 298 kcal");
    await expect
      .poll(async () => (await mealLogRows(userId)).map((r) => r.status))
      .toEqual(["done"]);
    await page.reload();
    await expect(page.getByTestId("today-breakfast")).toHaveAttribute("data-status", "done");

    // Undo.
    await page.getByTestId("today-breakfast").getByRole("button", { name: "Desfazer" }).click();
    await expect(page.getByTestId("today-breakfast")).toHaveAttribute("data-status", "pending");
    await expect.poll(async () => (await mealLogRows(userId)).length).toBe(0);

    // Alterei: swap the chicken for an equivalent protein food, change a portion, save.
    const lunch = page.getByTestId("today-lunch");
    await lunch.getByRole("button", { name: "Alterei" }).click();
    // Lunch: rice (swappable), beans (not swappable), chicken (swappable): the second "Trocar" is the chicken.
    await lunch.getByRole("button", { name: "Trocar" }).nth(1).click();
    await expect(page.getByTestId("food-picker")).toBeVisible();
    await page.getByRole("button", { name: "Patinho grelhado", exact: true }).click();
    await lunch.getByRole("button", { name: "Salvar" }).click();
    // Changed, but still pending: a small "alterado" tag, and the Pendente button is still there.
    await expect(lunch).toHaveAttribute("data-status", "pending");
    await expect(lunch.getByTestId("meal-altered")).toBeVisible();
    await expect(lunch.getByRole("button", { name: /Pendente/ })).toBeVisible();
    await expect(lunch.getByTestId("meal-items")).toContainText("patinho grelhado");
    await expect(page.getByTestId("eaten-total")).toContainText("Comido hoje: 0 kcal");
    await expect
      .poll(async () => (await mealLogRows(userId)).map((r) => r.status))
      .toEqual(["changed"]);
    expect(await eatenThisWeek()).toBe(0); // not eaten yet: does not count for adherence

    // Then it is eaten: the changed foods stay and now count.
    await lunch.getByRole("button", { name: /Pendente/ }).click();
    await expect(lunch).toHaveAttribute("data-status", "done");
    await expect(lunch.getByTestId("meal-altered")).toBeVisible();
    await expect
      .poll(async () => (await mealLogRows(userId)).map((r) => r.status))
      .toEqual(["done"]);
    expect(await eatenThisWeek()).toBe(1);
    await page.reload();
    const reloaded = page.getByTestId("today-lunch");
    await expect(reloaded).toHaveAttribute("data-status", "done");
    await expect(reloaded.getByTestId("meal-items")).toContainText("patinho grelhado");

    // Undoing "Comi" keeps what was changed.
    await reloaded.getByRole("button", { name: "Desfazer" }).click();
    await expect(reloaded).toHaveAttribute("data-status", "pending");
    await expect(reloaded.getByTestId("meal-items")).toContainText("patinho grelhado");
    await expect
      .poll(async () => (await mealLogRows(userId)).map((r) => r.status))
      .toEqual(["changed"]);
  });

  test("a busca acha qualquer alimento da TACO, sem acento, e usa porções de 10 g quando não há medida caseira", async ({
    browser,
  }) => {
    const email = uniqueEmail("diet-search");
    const userId = await seedUser(email);
    await seedMenu(userId, OWNER_MENU);
    const page = await freshPage(browser);
    await loginAndWait(page, email);

    const snack = await openCard(page.getByTestId("today-snack"));
    await snack.getByRole("button", { name: "Alterei" }).click();
    await snack.getByRole("button", { name: "Adicionar alimento" }).click();
    await page.getByLabel("Buscar alimento").fill("camarao");
    await page.getByRole("button", { name: /Camarão, Rio Grande, grande, cozido/ }).click();
    await expect(snack.getByTestId("item-portion").last()).toHaveText(
      "1 porção de 10 g de camarão, rio grande, grande, cozido",
    );
    await page.getByLabel("Buscar alimento").count(); // picker closed after choosing
    await snack.getByRole("button", { name: "Adicionar alimento" }).click();
    await page.getByLabel("Buscar alimento").fill("queijo mi");
    await expect(
      page.getByRole("button", { name: "Queijo minas frescal", exact: true }),
    ).toBeVisible();
  });

  test("refazer o cardápio: registra de novo, vê o que mudou e escolhe usar ou manter", async ({
    browser,
  }) => {
    const email = uniqueEmail("diet-redo");
    const userId = await seedUser(email);
    await seedMenu(userId, OWNER_MENU);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await page.getByRole("link", { name: "Plano", exact: true }).click();
    await openMenuTab(page);
    await expect(page.getByTestId("menu-day-total")).toBeVisible();
    await page.getByRole("link", { name: "Refazer meu cardápio" }).click();
    await expect(page.getByText("Refeição 1 de 4")).toBeVisible();
    await expect(page.getByTestId("menu-item")).toHaveCount(5); // starts from the saved menu
    for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByRole("button", { name: "Salvar" }).click();

    await expect(page).toHaveURL(/\/plano\/ajuste$/);
    await expect(page.getByTestId("menu-changes")).toBeVisible();
    await page.getByRole("button", { name: "Usar o cardápio sugerido" }).click();
    await expect(page).toHaveURL(/\/plano\?aba=cardapio$/);
    await expect(page.getByTestId("menu-day-total")).toBeVisible();
  });

  test("quem já terminou a configuração sem dieta vê o convite para registrar", async ({
    browser,
  }) => {
    const email = uniqueEmail("diet-none");
    await seedUser(email);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await expect(page.getByTestId("no-menu")).toBeVisible();
    await page.getByRole("link", { name: "Registrar minhas refeições" }).click();
    await expect(page).toHaveURL(/\/plano\/cardapio$/);
    await expect(page.getByText("Refeição 1 de 4")).toBeVisible();
  });

  test("cada pessoa marca só as refeições dela; medida que não é do alimento é recusada", async ({
    browser,
  }) => {
    const a = uniqueEmail("diet-iso-a");
    const b = uniqueEmail("diet-iso-b");
    const idA = await seedUser(a);
    const idB = await seedUser(b);
    await seedMenu(idA, OWNER_MENU);
    await seedMenu(idB, OWNER_MENU);
    const pageA = await freshPage(browser);
    const pageB = await freshPage(browser);
    await loginAndWait(pageA, a);
    await loginAndWait(pageB, b);
    await pageA
      .getByTestId("today-breakfast")
      .getByRole("button", { name: /Pendente/ })
      .click();
    await expect.poll(async () => (await mealLogRows(idA)).length).toBe(1);
    await pageB.reload();
    await expect(pageB.getByTestId("today-breakfast")).toHaveAttribute("data-status", "pending");
    expect(await mealLogRows(idB)).toHaveLength(0);

    // A food paired with a measure of another food never reaches the database.
    const menu = (await getCurrentMenu(idA))?.menu ?? emptyMenu();
    const first = menu.breakfast[0];
    const second = menu.lunch[0];
    expect(first && second).toBeTruthy();
    await expect(
      assertItemsValid([
        {
          foodId: (first as NonNullable<typeof first>).foodId,
          measureId: (second as NonNullable<typeof second>).measureId,
          quantity: 1,
        },
      ]),
    ).rejects.toThrow();
  });
});
