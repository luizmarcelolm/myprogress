import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { db } from "@/db";
import { eq } from "drizzle-orm";
import { profile, progressPhoto } from "@/db/schema";
import { todayInSaoPaulo } from "@/lib/profile/age";
import { monthOf } from "@/lib/photos/month";
import { phoneContext, loginAndWait, seedUser, uniqueEmail } from "./helpers";

async function jpeg(color: string) {
  return sharp({ create: { width: 600, height: 800, channels: 3, background: color } })
    .jpeg()
    .toBuffer();
}

/** A page that still shows the photo popup (the shared helpers hide it). */
async function pageWithPrompt(browser: import("@playwright/test").Browser, email: string) {
  const page = await (await browser.newContext(phoneContext)).newPage();
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha", { exact: true }).fill("senha-e2e-12345");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL(/\/hoje$/);
  return page;
}

test.describe("fotos mensais de progresso", () => {
  test("o popup aparece, pode ser pulado, e enviar a foto o tira de vez", async ({ browser }) => {
    const email = uniqueEmail("foto");
    await seedUser(email);
    const page = await pageWithPrompt(browser, email);

    const prompt = page.getByTestId("photo-prompt");
    await expect(prompt).toBeVisible();
    await prompt.getByRole("button", { name: "Agora não" }).click();
    await expect(prompt).toBeHidden();

    // A new opening of the app (new tab, so a new session) asks again.
    const second = await pageWithPrompt(browser, email);
    await expect(second.getByTestId("photo-prompt")).toBeVisible();
    await second
      .getByTestId("photo-prompt")
      .getByTestId("photo-input")
      .setInputFiles({ name: "eu.jpg", mimeType: "image/jpeg", buffer: await jpeg("#336699") });
    await expect(second.getByTestId("photo-prompt")).toBeHidden();

    await second.goto("/progresso");
    await expect(second.getByTestId("photo-date")).toHaveText(
      todayInSaoPaulo().split("-").reverse().join("/"),
    );
    await expect(second.getByTestId("photo-image")).toBeVisible();

    // Once the month has its photo, opening the app again does not ask.
    const third = await pageWithPrompt(browser, email);
    await expect(third.getByTestId("photo-prompt")).toBeHidden();
  });

  test('"Não pedir mais neste mês" cala o popup; excluir a foto deixa o mês sem foto', async ({
    browser,
  }) => {
    const email = uniqueEmail("foto-mute");
    const userId = await seedUser(email);
    const page = await pageWithPrompt(browser, email);
    await page.getByTestId("photo-mute").click();
    await expect(page.getByTestId("photo-prompt")).toBeHidden();
    const again = await pageWithPrompt(browser, email);
    await expect(again.getByTestId("photo-prompt")).toBeHidden();
    // The silence is only for this month: pretend it was set last month.
    await db
      .update(profile)
      .set({ photoPromptMutedMonth: "2000-01" })
      .where(eq(profile.userId, userId));
    const next = await pageWithPrompt(browser, email);
    await expect(next.getByTestId("photo-prompt")).toBeVisible();

    await next
      .getByTestId("photo-prompt")
      .getByTestId("photo-input")
      .setInputFiles({
        name: "eu.jpg",
        mimeType: "image/jpeg",
        buffer: await jpeg("#336699"),
      });
    // The upload ends when the popup closes; leaving the page before that cancels it.
    await expect(next.getByTestId("photo-prompt")).toBeHidden();
    await next.goto("/progresso");
    await expect(next.getByTestId("photo-image")).toBeVisible();
    await next.getByRole("button", { name: "Excluir esta foto" }).click();
    await next.getByRole("button", { name: "Excluir foto", exact: true }).click();
    await expect(next.getByTestId("photo-image")).toBeHidden();
  });

  test("o arquivo que não é imagem é recusado", async ({ browser }) => {
    const email = uniqueEmail("foto-ruim");
    await seedUser(email);
    const page = await pageWithPrompt(browser, email);
    await page
      .getByTestId("photo-prompt")
      .getByTestId("photo-input")
      .setInputFiles({ name: "x.jpg", mimeType: "image/jpeg", buffer: Buffer.from("<svg/>") });
    // Looked up inside the popup: Next.js has its own role="alert" element (the route announcer).
    const prompt = page.getByTestId("photo-prompt");
    await expect(prompt.getByRole("alert")).toHaveText("Não consegui ler essa foto. Tente outra.");
    await expect(prompt).toBeVisible();
  });

  test("a foto de uma pessoa não abre para outra", async ({ browser }) => {
    const ownerId = await seedUser(uniqueEmail("foto-a"));
    const photoId = crypto.randomUUID();
    await db.insert(progressPhoto).values({
      id: photoId,
      userId: ownerId,
      month: monthOf(todayInSaoPaulo()),
      takenOn: todayInSaoPaulo(),
      mime: "image/jpeg",
      data: await jpeg("#aa3333"),
    });

    const other = uniqueEmail("foto-b");
    await seedUser(other);
    const page = await (await browser.newContext(phoneContext)).newPage();
    expect((await page.request.get(`/api/progresso/foto/${photoId}`)).status()).toBe(404); // signed out
    await loginAndWait(page, other);
    expect((await page.request.get(`/api/progresso/foto/${photoId}`)).status()).toBe(404);
    await page.goto("/progresso");
    await expect(page.getByTestId("photo-image")).toBeHidden();
  });
});
