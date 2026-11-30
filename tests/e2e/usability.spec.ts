import { expect, test, type Page } from "@playwright/test";
import { OWNER_MENU, seedMenu } from "./diet-helpers";
import {
  freshPage,
  login,
  loginAndWait,
  newAdminPage,
  openAllCards,
  seedUser,
  uniqueEmail,
} from "./helpers";
import { seedPlateWeight } from "./workout-helpers";

/** Smallest comfortable size for a finger (WCAG 2.5.5: 44 px; the scope asks 48 px for buttons). */
const MIN_TARGET = 44;
const MIN_FONT_PX = 14;

/** What is wrong on the screen: targets too small, text too small, sideways scrolling. */
async function problemsOn(page: Page): Promise<string[]> {
  return page.evaluate(
    ({ minTarget, minFont }) => {
      const problems: string[] = [];
      const label = (el: Element) =>
        `${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30)}"`;
      const visible = (el: Element) => {
        const style = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        return (
          style.visibility !== "hidden" &&
          style.display !== "none" &&
          box.width > 0 &&
          box.height > 0
        );
      };

      const targets = document.querySelectorAll<HTMLElement>(
        'a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="tab"]',
      );
      for (const el of targets) {
        if (!visible(el) || el.closest("next-route-announcer, nextjs-portal")) continue;
        const isCheck =
          el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio");
        const box = (isCheck ? (el.closest("label") ?? el) : el).getBoundingClientRect();
        if (box.height < minTarget || box.width < minTarget) {
          problems.push(
            `alvo pequeno: ${label(el)} ${Math.round(box.width)}x${Math.round(box.height)}`,
          );
        }
      }

      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const parent = node.parentElement;
        if (!parent || !node.textContent?.trim() || !visible(parent)) continue;
        if (parent.closest("script, style, next-route-announcer, nextjs-portal")) continue;
        const size = parseFloat(getComputedStyle(parent).fontSize);
        if (size < minFont) problems.push(`texto pequeno (${size}px): ${label(parent)}`);
      }

      const root = document.documentElement;
      if (root.scrollWidth > window.innerWidth + 1) {
        problems.push(`rolagem lateral: ${root.scrollWidth}px em ${window.innerWidth}px`);
      }
      return problems;
    },
    { minTarget: MIN_TARGET, minFont: MIN_FONT_PX },
  );
}

async function expectComfortable(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  expect(await problemsOn(page), path).toEqual([]);
}

test.describe("usabilidade no celular (Etapa 7)", () => {
  test("telas de quem já usa o app: alvos de toque, texto e sem rolagem lateral", async ({
    browser,
  }) => {
    const email = uniqueEmail("ux");
    const userId = await seedUser(email);
    await seedPlateWeight(userId, 5);
    await seedMenu(userId, OWNER_MENU);
    const page = await freshPage(browser);
    await loginAndWait(page, email);
    for (const path of [
      "/hoje",
      "/plano",
      "/progresso",
      "/perfil",
      "/perfil/dados",
      "/perfil/equipamentos",
      "/perfil/digital",
      "/plano/cardapio",
    ]) {
      await expectComfortable(page, path);
    }
    // Same screens with every card open: nothing may overflow or shrink.
    for (const path of ["/hoje", "/plano", "/plano?aba=cardapio", "/progresso"]) {
      await page.goto(path);
      await openAllCards(page.locator("main"));
      await page.waitForLoadState("networkidle");
      expect(await problemsOn(page), `${path} (cards abertos)`).toEqual([]);
    }
    await page.goto("/hoje");
    await page.getByRole("button", { name: "Iniciar treino" }).click();
    await expect(page.getByTestId("set-label")).toBeVisible();
    expect(await problemsOn(page), "/treino").toEqual([]);
    await page.getByRole("button", { name: "Instruções" }).click();
    expect(await problemsOn(page), "/treino (instruções)").toEqual([]);
  });

  test("login, configuração inicial e Administração", async ({ browser }) => {
    const anonymous = await freshPage(browser);
    await expectComfortable(anonymous, "/login");

    const fresh = uniqueEmail("ux-new");
    await seedUser(fresh, "user", { setup: "none" });
    const page = await freshPage(browser);
    await login(page, fresh);
    await expect(page).toHaveURL(/\/configuracao$/);
    expect(await problemsOn(page), "configuração (passo 1)").toEqual([]);

    const admin = await newAdminPage(browser);
    for (const path of ["/perfil/administracao", "/perfil/administracao/erros"]) {
      await expectComfortable(admin, path);
    }
  });
});
