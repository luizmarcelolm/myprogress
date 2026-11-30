import { expect, test, type Page } from "@playwright/test";
import { todayInSaoPaulo } from "@/lib/profile/age";
import { addDays } from "@/lib/progress/week";
import { applyAdjustment } from "@/server/report-decisions";
import { OWNER_MENU, seedMenu } from "./diet-helpers";
import {
  freshPage,
  loginAndWait,
  openAllCards,
  openCard,
  openMenuTab,
  seedUser,
  uniqueEmail,
} from "./helpers";
import {
  backdateProfile,
  deleteTodayMeasurement,
  latestTarget,
  measurementOn,
  reportWeeks,
  reportsOf,
  seedLiftsInWeek,
  seedMealsDone,
  seedWeek,
  todayMeasurement,
} from "./progress-helpers";

/** A user who has been around for weeks, with a menu, ready for a report about last week. */
async function seasoned(prefix: string) {
  const email = uniqueEmail(prefix);
  const userId = await seedUser(email);
  await seedMenu(userId, OWNER_MENU);
  await backdateProfile(userId);
  return { email, userId };
}

async function openToday(page: Page, email: string) {
  await loginAndWait(page, email);
  await page.getByRole("link", { name: "Hoje" }).click();
}

test.describe("acompanhamento semanal (Etapa 6)", () => {
  test("peso de hoje: salva com um toque e a cintura aparece junto quando falta na semana", async ({
    browser,
  }) => {
    const email = uniqueEmail("weigh");
    const userId = await seedUser(email);
    await deleteTodayMeasurement(userId); // the setup had saved today's weight
    const page = await freshPage(browser);
    await loginAndWait(page, email);

    const card = page.getByTestId("weigh-in-card");
    await expect(card).toContainText("Peso de hoje");
    await page.getByLabel("Peso (kg)").fill("65,4");
    await page.getByLabel("Cintura (cm)").fill("90");
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(card).toHaveCount(0); // gone at once
    await expect.poll(async () => (await todayMeasurement(userId))?.weightKg).toBe(65.4);
    expect((await todayMeasurement(userId))?.waistCm).toBe(90);
    await page.reload();
    await expect(page.getByTestId("weigh-in-card")).toHaveCount(0);
  });

  test("peso inválido é recusado com mensagem", async ({ browser }) => {
    const email = uniqueEmail("weigh-bad");
    const userId = await seedUser(email);
    await deleteTodayMeasurement(userId);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await page.getByLabel("Peso (kg)").fill("abc");
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Informe o peso em kg.")).toBeVisible();
    await page.getByLabel("Peso (kg)").fill("5");
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Peso entre 30 e 300 kg.")).toBeVisible();
  });

  test("com 3 semanas de dados: o relatório sai, o ajuste de +150 kcal espera confirmação e vira meta e cardápio", async ({
    browser,
  }) => {
    const { email, userId } = await seasoned("report");
    const [w0, w1, w2] = reportWeeks();
    await seedWeek(userId, w0, { weights: [66, 66, 66, 66, 66], waist: 92 });
    await seedWeek(userId, w1, { weights: [65.8, 65.8, 65.8, 65.8, 65.8], waist: 91 });
    await seedWeek(userId, w2, { weights: [65.2, 65.2, 65.2, 65.2, 65.2], waist: 90 }); // -0.9%
    await seedMealsDone(userId, w2, 24); // 86%

    const page = await freshPage(browser);
    await loginAndWait(page, email);
    const card = await openCard(page.getByTestId("report-card"));
    await expect(card).toBeVisible();
    await expect(card).toContainText(
      "Peso médio: 65,2 kg (−0,6 kg, −0,9%). Cintura: 90 cm (−1 cm).",
    );
    await expect(card).toContainText("Adesão: 86% das refeições, 0 de 5 treinos.");
    await expect(card).toContainText("Ajuste: +150 kcal (");
    expect((await latestTarget(userId))?.kcal).toBe(2060); // nothing changed yet: the person decides

    await card.getByRole("button", { name: "Aplicar ajuste" }).click();
    await expect(page.getByTestId("adjustment-applied")).toBeVisible();
    await expect.poll(async () => (await latestTarget(userId))?.kcal).toBe(2210);
    expect((await latestTarget(userId))?.reason).toContain("fast_loss");

    await page.getByRole("link", { name: "Perfil" }).click();
    await expect(page.getByTestId("target-kcal")).toHaveText("≈2.210 kcal");
    await page.getByRole("link", { name: "Plano", exact: true }).click();
    await openMenuTab(page);
    await expect(page.getByTestId("menu-day-total")).toBeVisible();

    // The report is made once, kept, and listed in Progresso.
    await page.getByRole("link", { name: "Hoje" }).click();
    await page.reload();
    expect(await reportsOf(userId)).toHaveLength(1);
    await page.getByRole("link", { name: "Progresso" }).click();
    await expect(page.getByTestId("past-report")).toHaveCount(1);
  });

  test("'Agora não' mantém tudo como está", async ({ browser }) => {
    const { email, userId } = await seasoned("dismiss");
    const [w0, w1, w2] = reportWeeks();
    await seedWeek(userId, w0, { weights: [66, 66, 66, 66], waist: 92 });
    await seedWeek(userId, w1, { weights: [65.8, 65.8, 65.8, 65.8], waist: 91 });
    await seedWeek(userId, w2, { weights: [65.1, 65.1, 65.1, 65.1], waist: 90 });
    await seedMealsDone(userId, w2, 25);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await (
      await openCard(page.getByTestId("report-card"))
    )
      .getByRole("button", { name: "Agora não" })
      .click();
    await expect(page.getByRole("button", { name: "Aplicar ajuste" })).toHaveCount(0);
    expect((await latestTarget(userId))?.kcal).toBe(2060);
    expect((await reportsOf(userId))[0]?.adjustmentStatus).toBe("dismissed");
  });

  test("força caindo 2 semanas seguidas em 2 exercícios: +150 kcal mesmo com o peso estável", async ({
    browser,
  }) => {
    const { email, userId } = await seasoned("strength");
    const [w0, w1, w2] = reportWeeks();
    for (const [week, supino, puxada] of [
      [w0, 20, 40],
      [w1, 18, 38],
      [w2, 16, 36],
    ] as const) {
      await seedWeek(userId, week, { weights: [65, 65, 65, 65, 65], waist: 91 });
      await seedLiftsInWeek(userId, week, {
        "supino-halteres": [{ reps: 10, weightKg: supino }],
        "puxada-frontal": [{ reps: 10, weightKg: puxada }],
      });
    }
    await seedMealsDone(userId, w2, 24);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    const card = await openCard(page.getByTestId("report-card"));
    await expect(card).toContainText("Força: 2 exercícios caíram pela 2ª semana.");
    await expect(card).toContainText("Ajuste: +150 kcal");
    expect((await reportsOf(userId))[0]?.rule).toBe("strength_declining");
  });

  test("menos de 4 pesagens: só avisa, sem botão de ajuste", async ({ browser }) => {
    const { email, userId } = await seasoned("few");
    const [w0, w1, w2] = reportWeeks();
    await seedWeek(userId, w0, { weights: [66, 66, 66, 66] });
    await seedWeek(userId, w1, { weights: [65.8, 65.8, 65.8, 65.8] });
    await seedWeek(userId, w2, { weights: [62, 62, 62] }); // a big drop, but only 3 weigh-ins
    await seedMealsDone(userId, w2, 24);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    const card = await openCard(page.getByTestId("report-card"));
    await expect(card).toContainText(
      "Poucas pesagens nesta semana (3 de 4). Nenhum ajuste desta vez.",
    );
    await expect(page.getByRole("button", { name: "Aplicar ajuste" })).toHaveCount(0);
    expect((await latestTarget(userId))?.kcal).toBe(2060);
  });

  test("adesão de 60%: não corta calorias; o foco é seguir o plano", async ({ browser }) => {
    const { email, userId } = await seasoned("adherence");
    const [w0, w1, w2] = reportWeeks();
    await seedWeek(userId, w0, { weights: [65, 65, 65, 65], waist: 91 });
    await seedWeek(userId, w1, { weights: [65, 65, 65, 65], waist: 91 });
    await seedWeek(userId, w2, { weights: [65.3, 65.3, 65.3, 65.3], waist: 91 }); // +0.46%: would cut 100 kcal
    await seedMealsDone(userId, w2, 17); // 61%
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await expect(await openCard(page.getByTestId("report-card"))).toContainText(
      "Ajuste: nenhum. O foco desta semana é seguir o plano.",
    );
    await expect(page.getByRole("button", { name: "Aplicar ajuste" })).toHaveCount(0);
  });

  test("cintura/altura de 0,50 ou menos por 2 semanas sugere Ganho de massa, e a pessoa confirma", async ({
    browser,
  }) => {
    const { email, userId } = await seasoned("switch");
    const [w0, w1, w2] = reportWeeks();
    await seedWeek(userId, w0, { weights: [65, 65, 65, 65], waist: 84 });
    await seedWeek(userId, w1, { weights: [65, 65, 65, 65], waist: 82 });
    await seedWeek(userId, w2, { weights: [65, 65, 65, 65], waist: 81 });
    await seedMealsDone(userId, w2, 24);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await openCard(page.getByTestId("report-card"));
    const suggestion = page.getByTestId("goal-suggestion");
    await expect(suggestion).toContainText("Ganho de massa");
    await suggestion.getByRole("button", { name: "Concordo" }).click();
    await expect(page).toHaveURL(/\/plano\/ajuste$/);
    await page.getByRole("link", { name: "Perfil" }).click();
    await expect(page.getByTestId("targets")).toContainText("Ganho de massa");
    expect((await latestTarget(userId))?.reason).toBe("Troca de perfil");
    expect((await latestTarget(userId))?.kcal).toBeGreaterThan(2060);
  });

  test("as telas mostram os gráficos: peso com média de 7 dias, cintura semanal e cargas", async ({
    browser,
  }) => {
    const { email, userId } = await seasoned("charts");
    const [w0, w1, w2] = reportWeeks();
    for (const [week, weights, waist, load] of [
      [w0, [66, 65.9, 66.1, 66, 66], 92, 18],
      [w1, [65.8, 65.7, 65.9, 65.8, 65.8], 91, 20],
      [w2, [65.3, 65.2, 65.1, 65.2, 65.2], 90, 22],
    ] as const) {
      await seedWeek(userId, week, { weights: [...weights], waist });
      await seedLiftsInWeek(userId, week, {
        "supino-halteres": [{ reps: 10, weightKg: load }],
        "remada-sentada-maquina": [{ reps: 10, weightKg: load + 10 }],
      });
    }
    const page = await freshPage(browser);
    await openToday(page, email);
    await page.getByRole("link", { name: "Progresso" }).click();

    await openAllCards(page.locator("main"));
    await expect(page.getByTestId("weight-summary")).toContainText("média de 7 dias");
    await expect(page.getByTestId("waist-summary")).toContainText("Última: 91 cm"); // today's waist, saved by the setup;
    await expect(
      page.getByRole("img", { name: "Gráfico do peso diário e da média de 7 dias" }),
    ).toBeVisible();
    await expect(page.getByRole("img", { name: "Gráfico da cintura semanal" })).toBeVisible();
    await expect(
      page.getByRole("img", { name: /Gráfico da carga semanal: Supino com halteres/ }),
    ).toBeVisible();
    await expect(page.locator("svg.recharts-surface").first()).toBeVisible();

    // Choosing another exercise changes the chart.
    await page.getByLabel("Exercício").selectOption({ label: "Remada sentada na máquina" });
    await expect(
      page.getByRole("img", { name: /Gráfico da carga semanal: Remada sentada na máquina/ }),
    ).toBeVisible();
  });

  test("Medidas em Progresso: registra um dia esquecido, corrige um valor e mostra o que falta", async ({
    browser,
  }) => {
    const email = uniqueEmail("measures");
    const userId = await seedUser(email);
    await deleteTodayMeasurement(userId);
    const today = todayInSaoPaulo();
    const yesterday = addDays(today, -1);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await page.getByRole("link", { name: "Progresso" }).click();

    const section = page.getByTestId("measurements-section");
    await expect(section.getByTestId("status-weight")).toHaveText("Pendente");
    await expect(section.getByTestId("status-waist")).toHaveText("Pendente");
    await expect(section).toContainText("Altura não precisa ser medida de novo");

    // Yesterday was forgotten: register it here.
    await section.getByLabel("Dia").fill(yesterday);
    await section.getByLabel("Peso (kg)").fill("65,4");
    await section.getByLabel("Cintura (cm)").fill("90");
    await section.getByRole("button", { name: "Salvar medidas" }).click();
    await expect(section.getByText("Medidas salvas.")).toBeVisible();
    await expect(section.getByTestId("measurement-history")).toContainText(
      "65,4 kg · cintura 90 cm",
    );
    expect(await measurementOn(userId, yesterday)).toMatchObject({ weightKg: 65.4, waistCm: 90 });
    await expect(section.getByTestId("status-weight")).toHaveText("Pendente"); // today is still missing

    // Typo: tap the day in the list, fix the weight.
    await section.getByTestId("measurement-history").getByRole("button").first().click();
    await expect(section.getByLabel("Peso (kg)")).toHaveValue("65,4");
    await section.getByLabel("Peso (kg)").fill("65,0");
    await section.getByRole("button", { name: "Salvar medidas" }).click();
    await expect(section.getByText("Medidas salvas.")).toBeVisible();
    await expect.poll(async () => (await measurementOn(userId, yesterday))?.weightKg).toBe(65);

    // Not in the future, and a waist alone needs a weight for that day.
    await section.getByLabel("Dia").fill(addDays(today, 1));
    await section.getByLabel("Peso (kg)").fill("65");
    await section.getByRole("button", { name: "Salvar medidas" }).click();
    await expect(section.getByRole("alert")).toContainText("Escolha um dia até hoje");
    await section.getByLabel("Dia").fill(addDays(today, -3));
    await section.getByLabel("Cintura (cm)").fill("90");
    await section.getByLabel("Peso (kg)").fill("");
    await section.getByRole("button", { name: "Salvar medidas" }).click();
    await expect(section.getByRole("alert")).toContainText("ainda não tem peso");

    // Today's weight turns the status green.
    await section.getByLabel("Dia").fill(today);
    await section.getByLabel("Peso (kg)").fill("64,9");
    await section.getByRole("button", { name: "Salvar medidas" }).click();
    await expect(section.getByTestId("status-weight")).toHaveText("✓ Registrado");
  });

  test("quem acabou de entrar não recebe relatório de uma semana em que não existia", async ({
    browser,
  }) => {
    const email = uniqueEmail("newbie");
    await seedUser(email); // profile created now
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await expect(page.getByTestId("report-card")).toHaveCount(0);
  });

  test("ninguém aplica o ajuste de outra pessoa", async ({ browser }) => {
    const a = await seasoned("iso-a");
    const b = await seasoned("iso-b");
    const [w0, w1, w2] = reportWeeks();
    await seedWeek(a.userId, w0, { weights: [66, 66, 66, 66], waist: 92 });
    await seedWeek(a.userId, w1, { weights: [65.8, 65.8, 65.8, 65.8], waist: 91 });
    await seedWeek(a.userId, w2, { weights: [65.1, 65.1, 65.1, 65.1], waist: 90 });
    await seedMealsDone(a.userId, w2, 24);
    const pageA = await freshPage(browser);
    await loginAndWait(pageA, a.email);
    await expect(pageA.getByTestId("report-card")).toBeVisible();
    const report = (await reportsOf(a.userId))[0];
    expect(report?.adjustmentStatus).toBe("pending");

    expect(await applyAdjustment(b.userId, report?.id as string)).toBe(false);
    expect((await latestTarget(a.userId))?.kcal).toBe(2060);
    expect((await latestTarget(b.userId))?.kcal).toBe(2060);
    expect((await reportsOf(a.userId))[0]?.adjustmentStatus).toBe("pending");
  });
});
