import { expect, test, type Page } from "@playwright/test";
import { todayInSaoPaulo } from "@/lib/profile/age";
import { addDays, lastSunday } from "@/lib/progress/week";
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
  seedMeasurement,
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
  test("pesagem da semana: peso e cintura juntos, salva com um toque e o card some até o próximo domingo", async ({
    browser,
  }) => {
    const email = uniqueEmail("weigh");
    const userId = await seedUser(email);
    await deleteTodayMeasurement(userId); // the setup had saved today's weigh-in
    const page = await freshPage(browser);
    await loginAndWait(page, email);

    const card = page.getByTestId("weigh-in-card");
    await expect(card).toContainText(/pesagem de domingo/i); // "Faltou a pesagem de domingo" on other days
    await page.getByLabel("Peso (kg)").fill("65,4");
    await page.getByLabel("Cintura (cm)").fill("90");
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(card).toHaveCount(0); // gone at once
    await expect.poll(async () => (await todayMeasurement(userId))?.weightKg).toBe(65.4);
    expect((await todayMeasurement(userId))?.waistCm).toBe(90);
    await page.reload();
    await expect(page.getByTestId("weigh-in-card")).toHaveCount(0);
  });

  test("com o peso do domingo salvo e sem cintura, o card pede só a cintura e guarda no mesmo dia", async ({
    browser,
  }) => {
    const email = uniqueEmail("weigh-waist");
    const userId = await seedUser(email);
    await deleteTodayMeasurement(userId);
    const sunday = lastSunday(todayInSaoPaulo());
    await seedMeasurement(userId, sunday, { weightKg: 65 });
    const page = await freshPage(browser);
    await loginAndWait(page, email);

    await expect(page.getByTestId("weigh-in-card")).toBeVisible();
    await expect(page.getByLabel("Peso (kg)")).toHaveCount(0);
    await page.getByLabel("Cintura (cm)").fill("90");
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByTestId("weigh-in-card")).toHaveCount(0);
    await expect.poll(async () => (await measurementOn(userId, sunday))?.waistCm).toBe(90);
    await page.reload();
    await expect(page.getByTestId("weigh-in-card")).toHaveCount(0); // nothing more is asked all week
  });

  test("quem já pesou desde o último domingo não vê o card", async ({ browser }) => {
    const email = uniqueEmail("weigh-done");
    const userId = await seedUser(email);
    await deleteTodayMeasurement(userId);
    await seedMeasurement(userId, lastSunday(todayInSaoPaulo()), { weightKg: 65, waistCm: 91 });
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await expect(page.getByTestId("today-header")).toBeVisible();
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
    await seedWeek(userId, w0, { weight: 66, waist: 92 });
    await seedWeek(userId, w1, { weight: 65.5, waist: 91 }); // -0.8%
    await seedWeek(userId, w2, { weight: 64.9, waist: 90 }); // -0.9%: two falls in a row
    await seedMealsDone(userId, w2, 17); // 85% of 4 meals x 5 training days

    const page = await freshPage(browser);
    await loginAndWait(page, email);
    const card = await openCard(page.getByTestId("report-card"));
    await expect(card).toBeVisible();
    await expect(card).toContainText("Peso: 64,9 kg (−0,6 kg, −0,9%). Cintura: 90 cm (−1 cm).");
    await expect(card).toContainText("Adesão: 85% das refeições, 0 de 5 treinos.");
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
    await seedWeek(userId, w0, { weight: 66, waist: 92 });
    await seedWeek(userId, w1, { weight: 65.4, waist: 91 });
    await seedWeek(userId, w2, { weight: 64.7, waist: 90 });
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
      await seedWeek(userId, week, { weight: 65, waist: 91 });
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

  test("sem pesagem no domingo da semana: só avisa, sem botão de ajuste", async ({ browser }) => {
    const { email, userId } = await seasoned("few");
    const [w0, w1, w2] = reportWeeks();
    await seedWeek(userId, w0, { weight: 66 });
    await seedWeek(userId, w1, { weight: 65.4 });
    await seedWeek(userId, w2, {}); // the week to report has no weigh-in
    await seedMealsDone(userId, w2, 24);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    const card = await openCard(page.getByTestId("report-card"));
    await expect(card).toContainText("Peso: sem pesagem.");
    await expect(card).toContainText(
      "Sem pesagem de domingo nesta semana. Nenhum ajuste desta vez.",
    );
    await expect(page.getByRole("button", { name: "Aplicar ajuste" })).toHaveCount(0);
    expect((await latestTarget(userId))?.kcal).toBe(2060);
  });

  test("uma queda grande em um domingo só espera o próximo: avisa e não oferece ajuste", async ({
    browser,
  }) => {
    const { email, userId } = await seasoned("wait");
    const [w0, w1, w2] = reportWeeks();
    await seedWeek(userId, w0, { weight: 66 });
    await seedWeek(userId, w1, { weight: 66 });
    await seedWeek(userId, w2, { weight: 65.2 }); // -1.2%, but only this Sunday
    await seedMealsDone(userId, w2, 24);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    const card = await openCard(page.getByTestId("report-card"));
    await expect(card).toContainText("Peso: 65,2 kg (−0,8 kg, −1,2%).");
    await expect(card).toContainText("o ajuste só vem se repetir no próximo domingo");
    await expect(page.getByRole("button", { name: "Aplicar ajuste" })).toHaveCount(0);
    expect((await latestTarget(userId))?.kcal).toBe(2060);
  });

  test("adesão de 60%: não corta calorias; o foco é seguir o plano", async ({ browser }) => {
    const { email, userId } = await seasoned("adherence");
    const [w0, w1, w2] = reportWeeks();
    await seedWeek(userId, w0, { weight: 64.7, waist: 91 });
    await seedWeek(userId, w1, { weight: 65, waist: 91 });
    await seedWeek(userId, w2, { weight: 65.3, waist: 91 }); // rising two Sundays: would cut 100 kcal
    await seedMealsDone(userId, w2, 12); // 60% of 4 meals x 5 training days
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
    await seedWeek(userId, w0, { weight: 65, waist: 84 });
    await seedWeek(userId, w1, { weight: 65, waist: 82 });
    await seedWeek(userId, w2, { weight: 65, waist: 81 });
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

  test("as telas mostram os gráficos: peso semanal, cintura semanal e cargas", async ({
    browser,
  }) => {
    const { email, userId } = await seasoned("charts");
    const [w0, w1, w2] = reportWeeks();
    for (const [week, weight, waist, load] of [
      [w0, 66, 92, 18],
      [w1, 65.8, 91, 20],
      [w2, 65.2, 90, 22],
    ] as const) {
      await seedWeek(userId, week, { weight, waist });
      await seedLiftsInWeek(userId, week, {
        "supino-halteres": [{ reps: 10, weightKg: load }],
        "remada-sentada-maquina": [{ reps: 10, weightKg: load + 10 }],
      });
    }
    const page = await freshPage(browser);
    await openToday(page, email);
    await page.getByRole("link", { name: "Progresso" }).click();

    await openAllCards(page.locator("main"));
    await expect(page.getByTestId("weight-summary")).toContainText("semana de");
    await expect(page.getByTestId("waist-summary")).toContainText("Última: 91 cm"); // today's waist, saved by the setup;
    await expect(page.getByRole("img", { name: "Gráfico do peso semanal" })).toBeVisible();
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
    const earlier = addDays(today, -10); // before the last Sunday: today still has to be weighed
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await page.getByRole("link", { name: "Progresso" }).click();

    const section = page.getByTestId("measurements-section");
    // One item for the week: weight and waist are measured together, on Sunday.
    await expect(section.getByTestId("status-week")).toHaveText("Pendente");
    await expect(section.getByText("Medidas da semana")).toBeVisible();
    await expect(section.getByText("Peso da semana")).toHaveCount(0);
    await expect(section.getByText("Cintura da semana")).toHaveCount(0);
    await expect(section).toContainText("uma vez por semana, no domingo");
    // No long explanation: only the button to change the height.
    await expect(
      section.getByRole("link", { name: "Mudar a altura (Editar dados)" }),
    ).toBeVisible();
    await expect(section).not.toContainText("depois do banheiro");
    // The week is missing: the form is the point of the section, so there is nothing to cancel.
    await expect(section.getByRole("button", { name: "Cancelar" })).toHaveCount(0);

    // A day that was forgotten: register it here.
    await section.getByLabel("Dia").fill(earlier);
    await section.getByLabel("Peso (kg)").fill("65,4");
    await section.getByLabel("Cintura (cm)").fill("90");
    await section.getByRole("button", { name: "Salvar medidas" }).click();
    await expect(section.getByText("Medidas salvas.")).toBeVisible();
    await expect(section.getByTestId("measurement-history")).toContainText(
      "65,4 kg · cintura 90 cm",
    );
    expect(await measurementOn(userId, earlier)).toMatchObject({ weightKg: 65.4, waistCm: 90 });
    await expect(section.getByTestId("status-week")).toHaveText("Pendente"); // this week is still missing

    // Typo: tap the day in the list, fix the weight.
    await section.getByTestId("measurement-history").getByRole("button").first().click();
    await expect(section.getByLabel("Peso (kg)")).toHaveValue("65,4");
    await section.getByLabel("Peso (kg)").fill("65,0");
    await section.getByRole("button", { name: "Salvar medidas" }).click();
    await expect(section.getByText("Medidas salvas.")).toBeVisible();
    await expect.poll(async () => (await measurementOn(userId, earlier))?.weightKg).toBe(65);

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

    // Weight alone does not complete the week; weight and waist together do.
    await section.getByLabel("Dia").fill(today);
    await section.getByLabel("Peso (kg)").fill("64,9");
    await section.getByRole("button", { name: "Salvar medidas" }).click();
    await expect(section.getByText("Medidas salvas.")).toBeVisible();
    await expect(section.getByTestId("status-week")).toHaveText("Pendente");
    await section.getByLabel("Cintura (cm)").fill("90");
    await section.getByRole("button", { name: "Salvar medidas" }).click();
    await expect(section.getByTestId("status-week")).toHaveText("✓ Registrado");
  });

  test('Medidas com a semana em dia: só os status e a lista; o formulário abre em "Corrigir ou registrar outro dia"', async ({
    browser,
  }) => {
    const email = uniqueEmail("measures-ok");
    const userId = await seedUser(email); // the setup saved today's weight and waist
    const today = todayInSaoPaulo();
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await page.getByRole("link", { name: "Progresso" }).click();

    const section = page.getByTestId("measurements-section");
    await expect(section.getByTestId("status-week")).toHaveText("✓ Registrado");
    await expect(section.getByTestId("measurement-history")).toBeVisible();
    await expect(section.getByLabel("Peso (kg)")).toHaveCount(0);
    await expect(section.getByRole("button", { name: "Salvar medidas" })).toHaveCount(0);

    await section.getByRole("button", { name: "Corrigir ou registrar outro dia" }).click();
    await expect(section.getByLabel("Dia")).toHaveValue(today);
    await expect(section.getByLabel("Peso (kg)")).toHaveValue("65"); // today's value, to correct it
    await section.getByLabel("Peso (kg)").fill("64,8");
    await section.getByRole("button", { name: "Salvar medidas" }).click();
    await expect(section.getByText("Medidas salvas.")).toBeVisible();
    await expect.poll(async () => (await measurementOn(userId, today))?.weightKg).toBe(64.8);
    // Everything is in order again: the form goes back behind the button.
    await expect(
      section.getByRole("button", { name: "Corrigir ou registrar outro dia" }),
    ).toBeVisible();
    await expect(section.getByLabel("Peso (kg)")).toHaveCount(0);

    // The form can be closed again without saving.
    await section.getByRole("button", { name: "Corrigir ou registrar outro dia" }).click();
    await section.getByLabel("Peso (kg)").fill("70");
    await section.getByRole("button", { name: "Cancelar" }).click();
    await expect(section.getByLabel("Peso (kg)")).toHaveCount(0);
    await expect(
      section.getByRole("button", { name: "Corrigir ou registrar outro dia" }),
    ).toBeVisible();
    expect((await measurementOn(userId, today))?.weightKg).toBe(64.8); // nothing was saved

    // Tapping a day in the list also opens the form, with that day.
    await expect(section.getByTestId("measurement-history")).toContainText("64,8 kg"); // list refreshed
    await section.getByTestId("measurement-history").getByRole("button").first().click();
    await expect(section.getByLabel("Peso (kg)")).toHaveValue("64,8");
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
    await seedWeek(a.userId, w0, { weight: 66, waist: 92 });
    await seedWeek(a.userId, w1, { weight: 65.4, waist: 91 });
    await seedWeek(a.userId, w2, { weight: 64.7, waist: 90 }); // two falls in a row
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
