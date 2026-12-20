import { expect, test, type Page } from "@playwright/test";
import {
  answerEquipment,
  registerSimpleDiet,
  startFromSummary,
  finishSetup,
  fillSetupUntilGoal,
  freshPage,
  login,
  loginAndWait,
  openAllCards,
  seedUser,
  uniqueEmail,
} from "./helpers";
import { seedFinishedWorkout } from "./workout-helpers";

const FORBIDDEN = [
  "agachamento livre",
  "afundo",
  "salto",
  "corrida",
  "cadeira extensora",
  "nuca",
  "remada alta",
  "paralelas",
];

async function openPlan(page: Page) {
  await page.getByRole("link", { name: "Plano", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Plano" })).toBeVisible();
  await openAllCards(page.getByTestId("plan-day"));
}

test.describe("plano de treino (Etapa 3)", () => {
  test("o plano de 5 dias aparece com fotos e sem exercícios proibidos para joelho e ombro", async ({
    browser,
  }) => {
    const email = uniqueEmail("plan5");
    await seedUser(email); // knee + shoulder restrictions, 5 days
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await openPlan(page);

    await expect(page.getByTestId("plan-day")).toHaveCount(5);
    await expect(page.getByTestId("card-title").filter({ hasText: /1\. Superior/ })).toBeVisible();
    await expect(page.getByTestId("card-title").filter({ hasText: /5\. Pernas/ })).toBeVisible();
    await expect(page.getByTestId("plan-exercise")).toHaveCount(26);
    await expect(page.getByText("Supino com halteres")).toBeVisible();
    await expect(page.getByText("3 × 8–12").first()).toBeVisible();

    // Photos: every one of them loads.
    const images = page.getByTestId("plan-exercise").locator("img");
    await expect(images).toHaveCount(26);
    await expect(async () => {
      const broken = await images.evaluateAll(
        (list) =>
          list.filter(
            (img) =>
              !(img as HTMLImageElement).complete || (img as HTMLImageElement).naturalWidth === 0,
          ).length,
      );
      expect(broken).toBe(0);
    }).toPass();

    const text = (await page.locator("main").innerText()).toLowerCase();
    for (const word of FORBIDDEN) expect(text, word).not.toContain(word);
    await expect(page.getByText("é uma proposta")).toHaveCount(0);
  });

  test("sem restrição marcada o plano de 5 dias é a proposta com supino com barra, agachamento e mais perna", async ({
    browser,
  }) => {
    const email = uniqueEmail("plan-free");
    await seedUser(email, "user", { restrictions: [] });
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await openPlan(page);

    await expect(page.getByTestId("plan-day")).toHaveCount(5);
    await expect(page.getByTestId("proposal-note")).toContainText("para quem não marcou restrição");
    for (const name of [
      "Supino reto com barra",
      "Agachamento livre com barra",
      "Cadeira extensora",
      "Desenvolvimento com halteres",
    ]) {
      await expect(page.getByText(name, { exact: true }).first()).toBeVisible();
    }
    // Barbell bench press first, then the dumbbell incline, as the instructor does it.
    const monday = page.getByTestId("plan-day").first().getByTestId("plan-exercise");
    await expect(monday.nth(0)).toContainText("Supino reto com barra");
    await expect(monday.nth(1)).toContainText("Supino inclinado com halteres");
    await expect(page.getByTestId("plan-exercise")).toHaveCount(26);
    const images = page.getByTestId("plan-exercise").locator("img");
    await expect(async () => {
      const broken = await images.evaluateAll(
        (list) =>
          list.filter(
            (img) =>
              !(img as HTMLImageElement).complete || (img as HTMLImageElement).naturalWidth === 0,
          ).length,
      );
      expect(broken).toBe(0);
    }).toPass();
  });

  test("tirar as restrições em Editar dados remonta o plano com os exercícios da proposta, e marcá-las de novo volta ao modelo do escopo", async ({
    browser,
  }) => {
    const email = uniqueEmail("plan-unmark");
    await seedUser(email); // knee + shoulder
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await openPlan(page);
    await expect(page.getByText("Supino com halteres").first()).toBeVisible();
    await expect(page.getByText("Supino reto com barra")).toHaveCount(0);

    await page.goto("/perfil/dados");
    await page.getByRole("button", { name: "Joelho" }).click();
    await page.getByRole("button", { name: "Ombro" }).click();
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page).toHaveURL(/\/perfil$/);
    await openPlan(page);
    await expect(page.getByText("Supino reto com barra", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Agachamento livre com barra").first()).toBeVisible();

    await page.goto("/perfil/dados");
    await page.getByRole("button", { name: "Joelho" }).click();
    await page.getByRole("button", { name: "Ombro" }).click();
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page).toHaveURL(/\/perfil$/);
    await openPlan(page);
    await expect(page.getByText("Supino reto com barra")).toHaveCount(0);
    await expect(page.getByText("Agachamento livre")).toHaveCount(0);
    await expect(page.getByTestId("proposal-note")).toHaveCount(0);
  });

  test("planos de 2, 3, 4 e 6 dias seguem a divisão e avisam que são proposta", async ({
    browser,
  }) => {
    for (const [days, names] of [
      [2, ["Corpo inteiro A", "Corpo inteiro B"]],
      [6, ["Empurrar A", "Puxar A", "Pernas A", "Empurrar B", "Puxar B", "Pernas B"]],
      [3, ["Corpo inteiro A", "Corpo inteiro B", "Corpo inteiro A"]],
      [4, ["Superior A", "Inferior A", "Superior B", "Inferior B"]],
    ] as const) {
      const email = uniqueEmail(`plan${days}`);
      await seedUser(email, "user", { trainingDays: days });
      const page = await freshPage(browser);
      await loginAndWait(page, email);
      await openPlan(page);
      const titles = await page.getByTestId("plan-day").getByTestId("card-title").allInnerTexts();
      expect(titles.map((t) => t.replace(/^\d+\.\s*/, ""))).toEqual([...names]);
      await expect(page.getByText(`plano de ${days} dias é uma proposta`)).toBeVisible();
    }
  });

  test("aviso de minutos: menos de 60 corrido, mais de 60 vira caminhada ou mobilidade", async ({
    browser,
  }) => {
    const short = uniqueEmail("short");
    await seedUser(short, "user", { minutes: 45 });
    const a = await freshPage(browser);
    await loginAndWait(a, short);
    await openPlan(a);
    await expect(a.getByText("pode ficar corrido")).toBeVisible();

    const long = uniqueEmail("long");
    await seedUser(long, "user", { minutes: 90 });
    const b = await freshPage(browser);
    await loginAndWait(b, long);
    await openPlan(b);
    await expect(b.getByText("caminhada ou mobilidade")).toBeVisible();
  });

  test("marcar mais um dia de treino no perfil remonta o plano", async ({ browser }) => {
    const email = uniqueEmail("remount");
    await seedUser(email, "user", { trainingWeekdays: [1, 2, 3, 4, 5] });
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await page.goto("/perfil/dados");
    for (const day of ["Segunda", "Terça", "Quarta", "Quinta", "Sexta"]) {
      await expect(page.getByRole("button", { name: day, exact: true })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    }
    await expect(page.getByRole("button", { name: "Sábado", exact: true })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await expect(page.getByTestId("weekdays-count")).toHaveText(
      "5 dias de treino · 2 dias de descanso",
    );
    await page.getByRole("button", { name: "Sábado", exact: true }).click();
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page).toHaveURL(/\/perfil$/);
    await openPlan(page);
    await expect(page.getByTestId("plan-day")).toHaveCount(6);
  });

  test("com menos de 2 dias marcados o perfil não salva", async ({ browser }) => {
    const email = uniqueEmail("fewdays");
    await seedUser(email, "user", { trainingWeekdays: [1, 3] });
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await page.goto("/perfil/dados");
    await page.getByRole("button", { name: "Quarta", exact: true }).click();
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Marque de 2 a 6 dias de treino.")).toBeVisible();
    await expect(page).toHaveURL(/\/perfil\/dados$/);
  });
});

test.describe("passo 5: equipamentos", () => {
  test("sem leg press entra o substituto, com as mesmas séries e repetições", async ({
    browser,
  }) => {
    const email = uniqueEmail("nolegpress");
    await seedUser(email, "user", { setup: "none" });
    const page = await freshPage(browser);
    await login(page, email);
    await expect(page).toHaveURL(/\/configuracao$/);
    await fillSetupUntilGoal(page);
    await page.getByRole("button", { name: "Concordo" }).click();

    await expect(page.getByText("Passo 5 de 6")).toBeVisible();
    await expect(page.getByTestId("equipment-question")).toContainText("Tem ");
    // The question comes with the photo of an exercise that uses the machine.
    await expect(page.locator("main img").first()).toBeVisible();

    // Answer "no" to the leg press and watch the substitution being announced.
    const question = page.getByTestId("equipment-question");
    for (let i = 0; i < 20; i++) {
      const before = await question.innerText();
      if (before.includes("Leg press")) break;
      await page.getByRole("button", { name: "Sim", exact: true }).click();
      await expect(question).not.toHaveText(before);
    }
    await expect(question).toHaveText("Tem Leg press?");
    await page.getByRole("button", { name: "Não", exact: true }).click();

    // Before the next machine: the substitute, with its photo and a note that it is a substitution.
    const review = page.getByTestId("substitution-review");
    await expect(review).toBeVisible();
    await expect(question).toHaveCount(0);
    await expect(page.getByTestId("substitution-notice")).toContainText("Substituição");
    await expect(page.getByTestId("substitution-notice")).toContainText(
      "Sem Leg press: entra Agachamento goblet com amplitude parcial no lugar de Leg press com amplitude parcial (3 × 12–15).",
    );
    await expect(
      review.getByRole("img", { name: "Agachamento goblet com amplitude parcial" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Continuar", exact: true }).click();
    await expect(review).toHaveCount(0);

    await answerEquipment(page);
    await registerSimpleDiet(page);
    await openAllCards(page.getByTestId("plan-day"));
    await expect(
      page.getByText("Substitui: Leg press com amplitude parcial").first(),
    ).toBeVisible();
    await startFromSummary(page);

    await openPlan(page);
    await expect(page.getByText("Agachamento goblet com amplitude parcial").first()).toBeVisible();
    await expect(page.getByText("Leg press com amplitude parcial", { exact: true })).toHaveCount(0);
  });

  test("Perfil › Equipamentos: a academia ganhou o leg press, o exercício original volta e a sequência continua", async ({
    browser,
  }) => {
    const email = uniqueEmail("gym-new-machine");
    const userId = await seedUser(email, "user", { unavailable: ["leg_press_machine"] });
    await seedFinishedWorkout(userId, { dayOrder: 1, hoursAgo: 24 }); // next: Inferior
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await expect(page.getByTestId("workout-title")).toHaveText("Inferior");
    await openPlan(page);
    await expect(
      page.getByText("Substitui: Leg press com amplitude parcial").first(),
    ).toBeVisible();

    await page.getByRole("link", { name: "Perfil" }).click();
    await page.getByRole("link", { name: "Equipamentos da academia" }).click();
    const legPress = page.getByRole("group", { name: "Leg press" });
    await expect(legPress.getByRole("button", { name: "Não tem" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    // Never answered: counts as "Tem".
    await expect(
      page
        .getByRole("group", { name: "Mesa flexora" })
        .getByRole("button", { name: "Tem", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await legPress.getByRole("button", { name: "Tem", exact: true }).click();
    await page.getByRole("button", { name: "Salvar equipamentos" }).click();
    await expect(page.getByText("Equipamentos salvos. O treino foi remontado.")).toBeVisible();

    // Saving again without changes does not rebuild the plan.
    await page.getByRole("button", { name: "Salvar equipamentos" }).click();
    await expect(page.getByText("Nada mudou no treino.")).toBeVisible();

    await page.getByRole("link", { name: "Ver o plano" }).click();
    await expect(page.getByRole("heading", { name: "Plano" })).toBeVisible();
    await expect(page.getByText("Leg press com amplitude parcial").first()).toBeVisible();
    await expect(page.getByText("Substitui:")).toHaveCount(0);
    // The workout done before still places the person in the sequence of the new plan.
    await page.getByRole("link", { name: "Hoje" }).click();
    await expect(page.getByTestId("workout-title")).toHaveText("Inferior");
  });

  test("com o perfil salvo mas sem terminar, as telas levam ao passo 5", async ({ browser }) => {
    const email = uniqueEmail("pending");
    await seedUser(email, "user", { setup: "equipment" });
    const page = await freshPage(browser);
    await login(page, email);
    await expect(page).toHaveURL(/\/configuracao$/);
    await expect(page.getByText("Passo 5 de 6")).toBeVisible();
    await page.goto("/plano");
    await expect(page).toHaveURL(/\/configuracao$/);
    await finishSetup(page);
    await openPlan(page);
    await expect(page.getByTestId("plan-day")).toHaveCount(5);
  });

  test("cada pessoa tem o plano e os equipamentos só dela", async ({ browser }) => {
    const a = uniqueEmail("iso-plan-a");
    const b = uniqueEmail("iso-plan-b");
    await seedUser(a, "user", { unavailable: ["leg_press_machine"] });
    await seedUser(b);
    const pageA = await freshPage(browser);
    const pageB = await freshPage(browser);
    await loginAndWait(pageA, a);
    await loginAndWait(pageB, b);
    await openPlan(pageA);
    await openPlan(pageB);
    await expect(pageA.getByText("Agachamento goblet com amplitude parcial").first()).toBeVisible();
    await expect(pageB.getByText("Agachamento goblet com amplitude parcial")).toHaveCount(0);
  });
});
