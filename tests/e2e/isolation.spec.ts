import { expect, test } from "@playwright/test";
import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { invite, planExercise, setLog, weeklyReport, workoutSession } from "@/db/schema";
import { captureAction, replayAction } from "./action-replay";
import { OWNER_MENU, seedMenu } from "./diet-helpers";
import {
  E2E_PASSWORD,
  adminEmail,
  answerEquipment,
  createInviteViaUi,
  fillSetupUntilGoal,
  freshPage,
  login,
  loginAndWait,
  openAllCards,
  openCard,
  openMenuTab,
  newAdminPage,
  registerSimpleDiet,
  seedUser,
  startFromSummary,
  uniqueEmail,
} from "./helpers";
import {
  backdateProfile,
  reportWeeks,
  reportsOf,
  seedMealsDone,
  seedWeek,
} from "./progress-helpers";
import { feito, latestSessionId, seedPlateWeight, weightInput } from "./workout-helpers";

const SECRET_FOOD = "Sardinha em conserva"; // only in A's menu

/** A has a full life in the app: menu, plan, a workout in progress and a pending weekly report. */
async function richUser(prefix: string) {
  const email = uniqueEmail(prefix);
  const userId = await seedUser(email);
  await seedPlateWeight(userId, 5);
  await seedMenu(userId, { ...OWNER_MENU, snack: [["sardinha-conserva", 2]] });
  await backdateProfile(userId);
  const [w0, w1, w2] = reportWeeks();
  await seedWeek(userId, w0, { weights: [66, 66, 66, 66], waist: 92 });
  await seedWeek(userId, w1, { weights: [65.8, 65.8, 65.8, 65.8], waist: 91 });
  await seedWeek(userId, w2, { weights: [65.1, 65.1, 65.1, 65.1], waist: 90 });
  await seedMealsDone(userId, w2, 24);
  return { email, userId };
}

test.describe("isolamento entre usuários (Etapa 7)", () => {
  test("B não vê nada de A em nenhuma tela", async ({ browser }) => {
    const a = await richUser("iso-a");
    const b = await seedUser(uniqueEmail("iso-b"));
    const emailB = (await db.query.user.findFirst({ where: (u, { eq: e }) => e(u.id, b) }))
      ?.email as string;
    await seedMenu(b, OWNER_MENU);

    const pageA = await freshPage(browser);
    await loginAndWait(pageA, a.email);
    await expect(pageA.getByTestId("report-card")).toBeVisible(); // A has a report
    await pageA.getByRole("link", { name: "Plano", exact: true }).click();
    await openMenuTab(pageA);
    await openAllCards(pageA.getByTestId("menu-view"));
    await expect(
      pageA.getByText(SECRET_FOOD.toLowerCase(), { exact: false }).first(),
    ).toBeVisible();

    const pageB = await freshPage(browser);
    await loginAndWait(pageB, emailB);
    for (const path of [
      "/hoje",
      "/plano",
      "/progresso",
      "/perfil",
      "/perfil/dados",
      "/plano/cardapio",
    ]) {
      await pageB.goto(path);
      const text = (await pageB.locator("body").innerText()).toLowerCase();
      expect(text, path).not.toContain(a.email.toLowerCase());
      expect(text, path).not.toContain("sardinha");
    }
    await pageB.goto("/hoje");
    await expect(pageB.getByTestId("report-card")).toHaveCount(0);
    await pageB.goto("/progresso");
    await expect(pageB.getByTestId("past-report")).toHaveCount(0);
    expect(await reportsOf(b)).toHaveLength(0);
  });

  test("por URL: B não alcança Administração, erros nem backup; sem treino aberto não há /treino", async ({
    browser,
  }) => {
    const email = uniqueEmail("iso-url");
    await seedUser(email);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    for (const path of ["/perfil/administracao", "/perfil/administracao/erros"]) {
      expect((await page.goto(path))?.status(), path).toBe(404);
    }
    expect((await page.request.get("/api/admin/backup")).status()).toBe(404);
    await page.goto("/treino");
    await expect(page).toHaveURL(/\/hoje$/);

    const anonymous = await freshPage(browser);
    expect((await anonymous.request.get("/api/admin/backup")).status()).toBe(404);
    await anonymous.goto("/perfil/administracao/erros");
    await expect(anonymous).toHaveURL(/\/login$/);
  });

  test("chamada direta ao servidor: B não registra série no treino de A", async ({ browser }) => {
    const a = await richUser("direct-a");
    const b = await richUser("direct-b");
    const pageA = await freshPage(browser);
    await loginAndWait(pageA, a.email);
    await pageA.getByRole("button", { name: "Iniciar treino" }).click();
    await expect(pageA.getByTestId("set-label")).toBeVisible();
    const sessionA = (await latestSessionId(a.userId)) as string;
    const [slotA] = await db
      .select({ id: planExercise.id, exerciseId: planExercise.exerciseId })
      .from(planExercise)
      .innerJoin(workoutSession, eq(workoutSession.planDayId, planExercise.planDayId))
      .where(eq(workoutSession.id, sessionA))
      .limit(1);

    // B does a normal set, so the test learns which action the app calls.
    const pageB = await freshPage(browser);
    await loginAndWait(pageB, b.email);
    await pageB.getByRole("button", { name: "Iniciar treino" }).click();
    await weightInput(pageB).fill("20");
    const logSet = await captureAction(pageB, () => feito(pageB).click());

    // The same call, by hand, pointing at A's workout.
    const reply = await replayAction(pageB, logSet, [
      {
        id: crypto.randomUUID(),
        sessionId: sessionA,
        planExerciseId: slotA?.id,
        exerciseId: slotA?.exerciseId,
        setNumber: 1,
        weightKg: 99,
        reps: 10,
        effort: "on_point",
      },
    ]);
    expect(reply.body).toContain("Série recusada");
    const [rows] = await db
      .select({ total: count() })
      .from(setLog)
      .where(eq(setLog.sessionId, sessionA));
    expect(rows?.total).toBe(0);
  });

  test("chamada direta ao servidor: B não decide o relatório de A", async ({ browser }) => {
    const a = await richUser("report-a");
    const b = await richUser("report-b");
    const pageA = await freshPage(browser);
    await loginAndWait(pageA, a.email);
    await expect(pageA.getByTestId("report-card")).toBeVisible();
    const reportA = (await reportsOf(a.userId))[0];
    expect(reportA?.adjustmentStatus).toBe("pending");

    const pageB = await freshPage(browser);
    await loginAndWait(pageB, b.email);
    const reportB = await openCard(pageB.getByTestId("report-card"));
    const decide = await captureAction(pageB, () =>
      reportB.getByRole("button", { name: "Agora não" }).click(),
    );
    const reply = await replayAction(pageB, decide, [reportA?.id, "applyAdjustment"]);
    expect(reply.body).toContain("Essa decisão não está mais disponível");
    const [after] = await db
      .select()
      .from(weeklyReport)
      .where(eq(weeklyReport.id, reportA?.id as string));
    expect(after?.adjustmentStatus).toBe("pending");
  });

  test("chamada direta ao servidor: usuário comum não gera convite nem mexe em usuários", async ({
    browser,
  }) => {
    const admin = await newAdminPage(browser);
    await admin.goto("/perfil/administracao");
    const createInvite = await captureAction(admin, () =>
      admin.getByRole("button", { name: "Gerar convite" }).click(),
    );
    await expect(admin.getByTestId("invite-link")).toBeVisible(); // the admin's own call is done
    const [before] = await db.select({ total: count() }).from(invite);

    const email = uniqueEmail("plain-direct");
    await seedUser(email);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    const reply = await replayAction(page, createInvite, []);
    expect(reply.body).not.toContain("/convite/");
    const [after] = await db.select({ total: count() }).from(invite);
    expect(after?.total).toBe(before?.total);
  });

  test("o amigo entra pelo convite, faz a configuração inteira e não vê nada do dono", async ({
    browser,
  }) => {
    const admin = await newAdminPage(browser);
    const owner = (
      await db.query.user.findFirst({ where: (u, { eq: e }) => e(u.email, adminEmail()) })
    )?.id as string;
    await seedMenu(owner, { ...OWNER_MENU, snack: [["sardinha-conserva", 2]] });
    const link = await createInviteViaUi(admin);

    const friend = await freshPage(browser);
    const email = uniqueEmail("friend-full");
    await friend.goto(link);
    await friend.getByLabel("Nome").fill("Amigo");
    await friend.getByLabel("E-mail").fill(email);
    await friend.getByLabel(/^Senha/).fill(E2E_PASSWORD);
    await friend.getByRole("button", { name: "Criar conta" }).click();
    await expect(friend).toHaveURL(/\/configuracao$/);
    await fillSetupUntilGoal(friend);
    await friend.getByRole("button", { name: "Concordo" }).click();
    await answerEquipment(friend);
    await registerSimpleDiet(friend);
    await startFromSummary(friend);

    for (const path of ["/hoje", "/plano", "/progresso", "/perfil"]) {
      await friend.goto(path);
      const text = (await friend.locator("body").innerText()).toLowerCase();
      expect(text, path).not.toContain(adminEmail().toLowerCase());
      expect(text, path).not.toContain("sardinha");
    }
    expect((await friend.goto("/perfil/administracao"))?.status()).toBe(404);
    // And the friend can still sign out and back in.
    await friend.goto("/perfil");
    await friend.getByRole("button", { name: "Sair" }).click();
    await login(friend, email);
    await expect(friend).toHaveURL(/\/hoje$/);
  });
});
