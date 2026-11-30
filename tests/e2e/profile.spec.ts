import { expect, test } from "@playwright/test";
import {
  answerEquipment,
  registerSimpleDiet,
  startFromSummary,
  fillSetupUntilGoal,
  freshPage,
  loginAndWait,
  login,
  seedUser,
  uniqueEmail,
} from "./helpers";

test.describe("configuração inicial (passos 1 a 4)", () => {
  test("o dono vê Recomposição, 2.060 kcal e 104 g de proteína", async ({ browser }) => {
    const email = uniqueEmail("setup");
    await seedUser(email, "user", { setup: "none" });
    const page = await freshPage(browser);
    await login(page, email);
    await expect(page).toHaveURL(/\/configuracao$/);

    // Step 1 refuses empty data, with a clear message.
    await expect(page.getByText("Passo 1 de 6")).toBeVisible();
    await page.getByRole("button", { name: "Continuar" }).click();
    await expect(page.getByText("Escolha o sexo.")).toBeVisible();

    await fillSetupUntilGoal(page);
    await expect(page.getByText("Passo 4 de 6")).toBeVisible();
    await expect(page.getByTestId("recommendation")).toHaveText(
      "Sua cintura está 8,5 cm acima do ideal (82,5 cm para 1,65 m). Recomendamos Recomposição.",
    );
    await page.getByRole("button", { name: "Concordo" }).click();

    // Step 5 (equipment), then the summary with the targets.
    await expect(page.getByText("Passo 5 de 6")).toBeVisible();
    await answerEquipment(page);
    await registerSimpleDiet(page);
    await expect(page.getByTestId("target-kcal")).toHaveText("≈2.060 kcal");
    await expect(page.getByTestId("target-protein")).toHaveText("≈104 g");
    await startFromSummary(page);

    // The same numbers on the Perfil tab, and the setup is not offered again.
    await page.getByRole("link", { name: "Perfil" }).click();
    await expect(page.getByTestId("target-kcal")).toHaveText("≈2.060 kcal");
    await expect(page.getByTestId("target-protein")).toHaveText("≈104 g");
    await page.goto("/configuracao");
    await expect(page).toHaveURL(/\/hoje$/);
  });

  test("com cintura baixa recomenda Ganho de massa e dá para preferir outro", async ({
    browser,
  }) => {
    const email = uniqueEmail("gain");
    await seedUser(email, "user", { setup: "none" });
    const page = await freshPage(browser);
    await login(page, email);
    await expect(page).toHaveURL(/\/configuracao$/);
    await fillSetupUntilGoal(page, { waist: "82" });
    await expect(page.getByTestId("recommendation")).toHaveText(
      "Sua cintura está dentro do ideal (82,5 cm para 1,65 m). Recomendamos Ganho de massa.",
    );
    await page.getByRole("button", { name: "Prefiro outro (Recomposição)" }).click();
    await answerEquipment(page);
    await registerSimpleDiet(page);
    await expect(page.getByTestId("targets")).toContainText("Recomposição");
  });

  test("sem perfil, as telas do app levam à configuração", async ({ browser }) => {
    const email = uniqueEmail("gate");
    await seedUser(email, "user", { setup: "none" });
    const page = await freshPage(browser);
    await login(page, email);
    await expect(page).toHaveURL(/\/configuracao$/);
    await page.goto("/plano");
    await expect(page).toHaveURL(/\/configuracao$/);
  });
});

test.describe("tela Perfil", () => {
  test("editar o peso recalcula a proteína e mantém o histórico do dia", async ({ browser }) => {
    const email = uniqueEmail("edit");
    await seedUser(email);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await page.getByRole("link", { name: "Perfil" }).click();
    await expect(page.getByTestId("target-protein")).toHaveText("≈104 g");
    await expect(page.getByText("65 kg", { exact: true })).toBeVisible(); // summary of the profile

    await page.getByRole("link", { name: "Editar dados" }).click();
    await expect(page.getByLabel("Peso (kg)")).toHaveValue("65");
    await page.getByLabel("Peso (kg)").fill("70,5");
    await page.getByRole("button", { name: "Aumentar minutos por treino" }).click();
    await page.getByRole("button", { name: "Salvar" }).click();

    await expect(page).toHaveURL(/\/perfil$/);
    await expect(page.getByTestId("target-protein")).toHaveText("≈113 g");

    await page.getByRole("link", { name: "Editar dados" }).click();
    await expect(page.getByLabel("Peso (kg)")).toHaveValue("70,5");
    await expect(page.getByText("65 min")).toBeVisible();
  });

  test("dados inválidos são recusados com mensagem", async ({ browser }) => {
    const email = uniqueEmail("invalid");
    await seedUser(email);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await page.goto("/perfil/dados");
    await page.getByLabel("Altura (cm)").fill("50");
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Altura entre 120 e 230 cm.")).toBeVisible();
  });
});

test.describe("isolamento entre usuários", () => {
  test("editar o próprio perfil não altera o de outra pessoa", async ({ browser }) => {
    const emailA = uniqueEmail("iso-a");
    const emailB = uniqueEmail("iso-b");
    await seedUser(emailA);
    await seedUser(emailB);
    const a = await freshPage(browser);
    const b = await freshPage(browser);
    await loginAndWait(a, emailA);
    await loginAndWait(b, emailB);

    await a.goto("/perfil/dados");
    await a.getByLabel("Peso (kg)").fill("80");
    await a.getByRole("button", { name: "Salvar" }).click();
    await expect(a.getByTestId("target-protein")).toHaveText("≈128 g");

    await b.goto("/perfil");
    await expect(b.getByTestId("target-protein")).toHaveText("≈104 g");
    await b.goto("/perfil/dados");
    await expect(b.getByLabel("Peso (kg)")).toHaveValue("65");
  });
});
