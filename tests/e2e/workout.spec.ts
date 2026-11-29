import { expect, test, type Page } from "@playwright/test";
import { finishWorkout, logSet } from "@/server/workouts";
import { freshPage, loginAndWait, phoneContext, seedUser, uniqueEmail } from "./helpers";
import {
  doneAndSkipRest,
  feito,
  latestCardio,
  latestSessionId,
  loggedSlugs,
  runWorkout,
  seedFinishedWorkout,
  seedPlateWeight,
  weightInput,
} from "./workout-helpers";

test.describe("modo treino guiado (Etapa 4)", () => {
  test("cardio opcional no fim: esteira ou bicicleta, contado na semana", async ({ browser }) => {
    const email = uniqueEmail("cardio");
    const userId = await seedUser(email);
    await seedPlateWeight(userId, 5);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await page.getByRole("button", { name: "Iniciar treino" }).click();
    await runWorkout(page);

    const card = page.getByTestId("cardio-card");
    await expect(card).toContainText("15 min depois do treino. Nesta semana: 0 (meta: 2 a 3).");
    await page.getByRole("button", { name: "Bicicleta" }).click();
    await expect(card).toContainText("Nesta semana: 1");
    await page.getByRole("button", { name: "Bicicleta" }).click(); // tap again to undo
    await expect(card).toContainText("Nesta semana: 0");
    await page.getByRole("button", { name: "Esteira inclinada" }).click();
    await page.getByRole("button", { name: "Concluir" }).click();
    await expect(page).toHaveURL(/\/hoje$/);
    await expect.poll(() => latestCardio(userId)).toBe("treadmill");
  });

  test("um treino inteiro no celular: Hoje, séries, descanso, próximo exercício e resumo", async ({
    browser,
  }) => {
    const email = uniqueEmail("full");
    const userId = await seedUser(email);
    await seedPlateWeight(userId, 5);
    const page = await freshPage(browser);
    await loginAndWait(page, email);

    // Hoje: header with the weekday and the day's workout.
    await expect(page.getByTestId("today-header")).toHaveText(
      /^[A-ZÀ-Ú][a-zà-ú-]+(-feira)?, \d{2}\/\d{2}$/,
    );
    await expect(page.getByTestId("workout-title")).toHaveText("Superior");
    await expect(page.getByText("6 exercícios · ~60 min")).toBeVisible();
    await page.getByRole("button", { name: "Iniciar treino" }).click();
    await expect(page).toHaveURL(/\/treino$/);

    // First exercise: photo, name, set label, range, calibration hint.
    await expect(page.getByTestId("exercise-name")).toHaveText("Supino com halteres");
    await expect(page.getByTestId("set-label")).toHaveText("Série 1 de 3");
    await expect(page.getByText("8–12 repetições")).toBeVisible();
    await expect(page.getByTestId("calibration-hint")).toBeVisible();
    await expect(page.getByTestId("progress-text")).toHaveText("0 de 6 exercícios");

    // Set 1 with a typed load; the reps start at the top of the range.
    await weightInput(page).fill("20");
    await expect(page.getByText("12 reps")).toBeVisible();
    await feito(page).click();
    await expect(page.getByTestId("rest-timer")).toHaveText(/^[12]:\d\d$/);
    await page.getByRole("button", { name: "Pular descanso" }).click();
    // The next set carries the load.
    await expect(page.getByTestId("set-label")).toHaveText("Série 2 de 3");
    await expect(weightInput(page)).toHaveValue("20");

    await runWorkout(page);
    await expect(page.getByTestId("summary-sets")).toHaveText("16");
    await expect(page.getByTestId("progress-text")).toHaveText("6 de 6 exercícios");
    await expect(page.getByText("Nenhuma desta vez")).toBeVisible();
    await page.getByRole("button", { name: "Concluir" }).click();

    await expect(page).toHaveURL(/\/hoje$/);
    await expect(page.getByTestId("finished-today")).toBeVisible();
    await expect(page.getByTestId("workout-title")).toHaveText("Inferior");
  });

  test("calibração: 'Fácil' sobe a carga da série seguinte em um degrau; o treino não terminado continua", async ({
    browser,
  }) => {
    const email = uniqueEmail("calib");
    const userId = await seedUser(email);
    await seedPlateWeight(userId, 5);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await page.getByRole("button", { name: "Iniciar treino" }).click();

    await weightInput(page).fill("20");
    await page.getByRole("button", { name: "Fácil" }).click();
    await doneAndSkipRest(page);
    // Dumbbells go up 2 kg per step.
    await expect(page.getByTestId("set-label")).toHaveText("Série 2 de 3");
    await expect(weightInput(page)).toHaveValue("22");
    await page.getByRole("button", { name: "Pesado" }).click();
    await doneAndSkipRest(page);
    await expect(weightInput(page)).toHaveValue("20");

    // Leave in the middle: the same workout is still today's workout.
    await page.getByRole("link", { name: "Sair do treino" }).click();
    await expect(page).toHaveURL(/\/hoje$/);
    await expect(page.getByTestId("workout-title")).toHaveText("Superior");
    await expect(page.getByText("Você começou este treino e não terminou.")).toBeVisible();
    await page.getByRole("button", { name: "Continuar treino" }).click();
    await expect(page.getByTestId("set-label")).toHaveText("Série 3 de 3");
    await expect.poll(async () => (await loggedSlugs(userId)).length).toBe(2);
  });

  test("o treino seguinte já vem com as cargas ajustadas (3 séries no topo, sem 'Pesado')", async ({
    browser,
  }) => {
    const email = uniqueEmail("progress");
    const userId = await seedUser(email);
    await seedPlateWeight(userId, 5);
    // Superior done 2 days ago with all 3 sets at the top of the range, then Pernas (last day).
    await seedFinishedWorkout(userId, {
      dayOrder: 1,
      hoursAgo: 72,
      sets: { "supino-halteres": [12, 12, 12].map((reps) => ({ reps, weightKg: 20 })) },
    });
    await seedFinishedWorkout(userId, { dayOrder: 5, hoursAgo: 24 });

    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await expect(page.getByTestId("workout-title")).toHaveText("Superior");
    await page.getByRole("button", { name: "Iniciar treino" }).click();

    await expect(page.getByTestId("exercise-name")).toHaveText("Supino com halteres");
    await expect(weightInput(page)).toHaveValue("22"); // +1 step (2 kg)
    await expect(page.getByText("8 reps")).toBeVisible(); // back to the bottom of the range
    await expect(page.getByTestId("calibration-hint")).toHaveCount(0);
  });

  test("a placa é perguntada uma vez e o + sobe uma placa nas máquinas", async ({ browser }) => {
    const email = uniqueEmail("plate");
    const userId = await seedUser(email);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await page.getByRole("button", { name: "Iniciar treino" }).click();
    await runUntil(page, "Remada sentada na máquina");

    await expect(page.getByTestId("plate-prompt")).toBeVisible();
    await page.getByLabel("Peso de uma placa (kg)").fill("5");
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByTestId("set-label")).toHaveText("Série 1 de 3");
    await weightInput(page).fill("30");
    await page.getByRole("button", { name: "Aumentar carga" }).click();
    await expect(weightInput(page)).toHaveValue("35");
    await page.getByRole("button", { name: "Diminuir carga" }).click();
    await page.getByRole("button", { name: "Diminuir carga" }).click();
    await expect(weightInput(page)).toHaveValue("25");
    await doneAndSkipRest(page);

    // Never asked again, not even in the next workout.
    await page.getByRole("link", { name: "Sair do treino" }).click();
    expect(userId).toBeTruthy();
    await page.getByRole("button", { name: "Continuar treino" }).click();
    await expect(page.getByTestId("plate-prompt")).toHaveCount(0);
  });

  test("Trocar usa um substituto do mesmo músculo e grava o exercício feito", async ({
    browser,
  }) => {
    const email = uniqueEmail("swap");
    const userId = await seedUser(email);
    await seedPlateWeight(userId, 5);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await page.getByRole("button", { name: "Iniciar treino" }).click();

    // The first exercise (dumbbells) has no substitute, so there is no "Trocar".
    await expect(page.getByRole("button", { name: "Trocar" })).toHaveCount(0);
    await runUntil(page, "Remada sentada na máquina");
    await page.getByRole("button", { name: "Trocar" }).click();
    await page.getByRole("button", { name: "Remada sentada no cabo" }).click();
    await expect(page.getByTestId("exercise-name")).toHaveText("Remada sentada no cabo");
    await weightInput(page).fill("30");
    await doneAndSkipRest(page);
    await expect(page.getByTestId("set-label")).toHaveText("Série 2 de 3");
    await expect.poll(() => loggedSlugs(userId)).toContain("remada-sentada-cabo");
  });

  test("ⓘ mostra as instruções em português", async ({ browser }) => {
    const email = uniqueEmail("info");
    const userId = await seedUser(email);
    await seedPlateWeight(userId, 5);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    await page.getByRole("button", { name: "Iniciar treino" }).click();
    await page.getByRole("button", { name: "Instruções" }).click();
    await expect(page.getByTestId("info-panel")).toContainText("Deite no banco reto");
    await page.getByRole("button", { name: "Fechar" }).click();
    await expect(page.getByTestId("set-label")).toBeVisible();
  });

  test("sem internet as séries ficam no celular e são enviadas quando a conexão volta", async ({
    browser,
  }) => {
    const email = uniqueEmail("offline");
    const userId = await seedUser(email);
    await seedPlateWeight(userId, 5);
    const context = await browser.newContext(phoneContext);
    const page = await context.newPage();
    await loginAndWait(page, email);
    await page.getByRole("button", { name: "Iniciar treino" }).click();
    await expect(page.getByTestId("set-label")).toBeVisible();

    await context.setOffline(true);
    await weightInput(page).fill("20");
    await doneAndSkipRest(page);
    await doneAndSkipRest(page);
    await expect(page.getByTestId("set-label")).toHaveText("Série 3 de 3");
    expect(await loggedSlugs(userId)).toHaveLength(0); // nothing reached the server yet

    await context.setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event("online")));
    await expect.poll(async () => (await loggedSlugs(userId)).length, { timeout: 30_000 }).toBe(2);
  });

  test("ninguém registra série nem encerra o treino de outra pessoa", async ({ browser }) => {
    const owner = uniqueEmail("own");
    const stranger = uniqueEmail("stranger");
    const ownerId = await seedUser(owner);
    const strangerId = await seedUser(stranger);
    await seedPlateWeight(ownerId, 5);
    const page = await freshPage(browser);
    await loginAndWait(page, owner);
    await page.getByRole("button", { name: "Iniciar treino" }).click();
    await expect(page.getByTestId("set-label")).toBeVisible();
    const sessionId = (await latestSessionId(ownerId)) as string;

    const refused = await logSet(strangerId, {
      id: crypto.randomUUID(),
      sessionId,
      planExerciseId: "irrelevant",
      exerciseId: "irrelevant",
      setNumber: 1,
      weightKg: 10,
      reps: 10,
      effort: "on_point",
    });
    expect(refused).toBe(false);
    expect(
      await finishWorkout(strangerId, { sessionId, finishedAt: new Date().toISOString() }),
    ).toBe(false);
    expect(await latestSessionId(ownerId)).toBe(sessionId);
    expect(await loggedSlugs(ownerId)).toHaveLength(0);
  });
});

/**
 * Does sets until the screen shows the given exercise, or the plate question (which replaces the
 * set screen the first time a machine exercise comes up). First time with an exercise: types 20 kg.
 */
async function runUntil(page: Page, name: string) {
  const exerciseName = page.getByTestId("exercise-name");
  const plate = page.getByTestId("plate-prompt");
  for (let guard = 0; guard < 40; guard++) {
    await expect(exerciseName.or(plate)).toBeVisible();
    if (await plate.isVisible()) return;
    if ((await exerciseName.innerText()) === name) return;
    const weight = weightInput(page);
    if ((await weight.count()) > 0 && (await weight.inputValue()) === "") await weight.fill("20");
    await doneAndSkipRest(page);
  }
  throw new Error(`never reached ${name}`);
}
