import { expect, test } from "@playwright/test";
import { eq, like } from "drizzle-orm";
import { db } from "@/db";
import { errorLog } from "@/db/schema";
import { logError } from "@/server/errors";
import { onRequestError } from "../../instrumentation";
import {
  freshPage,
  loginAndWait,
  newAdminPage,
  phoneContext,
  seedUser,
  uniqueEmail,
} from "./helpers";

const MARK = "e2e-erro";

async function cleanErrors() {
  await db.delete(errorLog).where(like(errorLog.message, `%${MARK}%`));
}

test.describe("erros do sistema (Etapa 7)", () => {
  test.beforeEach(cleanErrors);
  test.afterAll(cleanErrors);

  test("o erro aparece na Administração, limpo de segredos, com detalhe para copiar e botão de resolver", async ({
    browser,
  }) => {
    await logError({
      source: "server",
      route: "/hoje?x=1",
      message: `${MARK} falhou ao ligar em postgresql://user:senha123@ep-x.neon.tech/db para ana@example.com`,
      stack: "Error: boom\n    at foo (file.ts:1:1)",
    });
    await logError({ source: "client", route: "/plano", message: `${MARK} outro erro` });
    const admin = await newAdminPage(browser);
    await admin.getByRole("link", { name: "Perfil" }).click();
    await expect(admin.getByRole("link", { name: /^Administração \(\d+\)$/ })).toBeVisible();
    await admin.goto("/perfil/administracao");
    await admin.getByRole("link", { name: /Erros do sistema \(\d+\)/ }).click();

    const items = admin.getByTestId("error-item").filter({ hasText: MARK });
    await expect(items).toHaveCount(2);
    const first = items.first();
    // Most recent first.
    await expect(first).toContainText("outro erro");
    const second = items.nth(1);
    await second.locator("summary").click();
    const detail = (await second.locator("pre").innerText()) + (await second.innerText());
    expect(detail).toContain("/hoje"); // the route
    expect(detail).not.toContain("?x=1");
    expect(detail).not.toContain("senha123");
    expect(detail).not.toContain("neon.tech");
    expect(detail).not.toContain("ana@example.com");
    await expect(second.getByRole("button", { name: "Copiar detalhe" })).toBeVisible();

    await second.getByRole("button", { name: "Marcar como resolvido" }).click();
    await expect(admin.getByTestId("error-item").filter({ hasText: MARK })).toHaveCount(1);
    await admin.getByRole("tab", { name: "Resolvidos" }).click();
    await expect(admin.getByTestId("error-item").filter({ hasText: MARK })).toHaveCount(1);
    await expect(
      admin.getByTestId("error-item").filter({ hasText: "falhou ao ligar" }),
    ).toBeVisible();
  });

  test("erros iguais somam no contador; um erro resolvido que volta reabre", async () => {
    const input = { source: "server", route: "/hoje", message: `${MARK} repetido` } as const;
    await logError(input);
    await logError(input);
    await logError(input);
    const [row] = await db
      .select()
      .from(errorLog)
      .where(eq(errorLog.message, `${MARK} repetido`));
    expect(row?.count).toBe(3);
    await db
      .update(errorLog)
      .set({ resolvedAt: new Date() })
      .where(eq(errorLog.id, row?.id as string));
    await logError(input);
    const [again] = await db
      .select()
      .from(errorLog)
      .where(eq(errorLog.message, `${MARK} repetido`));
    expect(again?.count).toBe(4);
    expect(again?.resolvedAt).toBeNull();
  });

  test("erros com mais de 90 dias são apagados sozinhos", async () => {
    const old = new Date(Date.now() - 100 * 86_400_000);
    await db.insert(errorLog).values({
      id: crypto.randomUUID(),
      fingerprint: `old-${crypto.randomUUID()}`,
      source: "server",
      route: "/hoje",
      message: `${MARK} antigo`,
      lastSeenAt: old,
      createdAt: old,
    });
    await logError({ source: "server", route: "/hoje", message: `${MARK} novo` });
    const rows = await db
      .select()
      .from(errorLog)
      .where(like(errorLog.message, `%${MARK}%`));
    expect(rows.map((r) => r.message)).toEqual([`${MARK} novo`]);
  });

  test("o gancho do Next.js (instrumentation) grava o erro do servidor", async () => {
    process.env.NEXT_RUNTIME = "nodejs";
    await onRequestError(new Error(`${MARK} na renderização`), {
      path: "/progresso",
      method: "GET",
    });
    const [row] = await db
      .select()
      .from(errorLog)
      .where(eq(errorLog.message, `${MARK} na renderização`));
    expect(row).toMatchObject({ source: "server", route: "/progresso" });
  });

  test("usuário comum não abre a tela de erros", async ({ browser }) => {
    const email = uniqueEmail("errors-plain");
    await seedUser(email);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    expect((await page.goto("/perfil/administracao/erros"))?.status()).toBe(404);
    await page.goto("/perfil");
    await expect(page.getByRole("link", { name: /Administração/ })).toHaveCount(0);
  });
});

test.describe("backup (Etapa 7)", () => {
  test("o administrador baixa um JSON com todas as tabelas, sem senhas nem sessões", async ({
    browser,
  }) => {
    const admin = await newAdminPage(browser);
    await admin.goto("/perfil/administracao");
    await expect(admin.getByRole("link", { name: "Baixar backup" })).toHaveAttribute(
      "href",
      "/api/admin/backup",
    );
    const response = await admin.request.get("/api/admin/backup");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-disposition"]).toMatch(
      /attachment; filename="backup-\d{4}-\d{2}-\d{2}\.json"/,
    );
    const raw = await response.text();
    const backup = JSON.parse(raw) as { app: string; tables: Record<string, unknown[]> };
    expect(backup.app).toBe("myprogress");
    for (const table of [
      "user",
      "profile",
      "workoutSession",
      "setLog",
      "mealLog",
      "weeklyReport",
      "food",
      "exercise",
    ]) {
      expect(Array.isArray(backup.tables[table]), table).toBe(true);
    }
    expect(backup.tables.user?.length).toBeGreaterThan(0);
    // Left out on purpose.
    for (const table of ["account", "session", "verification", "rateLimit", "passkey"])
      expect(backup.tables[table]).toBeUndefined();
    expect(raw).not.toContain("tokenHash");
    expect(raw).not.toMatch(/"password"/);
    expect(raw).not.toMatch(/scrypt|\$argon|\$2[aby]\$/);
  });
});

test.describe("app instalável (Etapa 7)", () => {
  test("manifesto, ícones e service worker", async ({ page, request }) => {
    await page.goto("/login");
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", /manifest/);
    const manifest = await (await request.get("/manifest.webmanifest")).json();
    expect(manifest).toMatchObject({
      name: "My Progress",
      start_url: "/hoje",
      display: "standalone",
      lang: "pt-BR",
    });
    const sizes = manifest.icons.map(
      (i: { sizes: string; purpose: string }) => `${i.sizes}:${i.purpose}`,
    );
    expect(sizes).toEqual(
      expect.arrayContaining(["192x192:any", "512x512:any", "512x512:maskable"]),
    );
    for (const icon of manifest.icons as { src: string }[]) {
      const res = await request.get(icon.src);
      expect(res.status(), icon.src).toBe(200);
      expect(res.headers()["content-type"]).toContain("image/png");
    }
    const worker = await request.get("/sw.js");
    expect(worker.status()).toBe(200);
    expect(worker.headers()["cache-control"]).toContain("no-cache");

    const registered = await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      return Boolean(registration.active);
    });
    expect(registered).toBe(true);
  });

  test("sem internet a tela mostra a explicação; páginas de pessoas nunca ficam guardadas", async ({
    browser,
  }) => {
    const email = uniqueEmail("pwa");
    await seedUser(email);
    const context = await browser.newContext(phoneContext);
    const page = await context.newPage();
    await loginAndWait(page, email);
    await page.getByRole("link", { name: "Plano", exact: true }).click();
    await page.evaluate(async () => (await navigator.serviceWorker.ready).active?.state);
    await page.reload(); // now the service worker controls the page
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));

    const cached = await page.evaluate(async () => {
      const urls: string[] = [];
      for (const name of await caches.keys()) {
        for (const request of await (await caches.open(name)).keys())
          urls.push(new URL(request.url).pathname);
      }
      return urls;
    });
    expect(cached).toContain("/offline.html");
    expect(
      cached.filter((p) => ["/hoje", "/plano", "/perfil", "/progresso", "/treino"].includes(p)),
    ).toEqual([]);
    expect(cached.some((p) => p.startsWith("/api/"))).toBe(false);

    await context.setOffline(true);
    await page.goto("/hoje").catch(() => undefined);
    await expect(page.getByText("Sem internet no momento.")).toBeVisible();
    await context.setOffline(false);
  });
});
