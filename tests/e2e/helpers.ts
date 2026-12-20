import { devices, expect, type Browser, type Locator, type Page } from "@playwright/test";
import { like } from "drizzle-orm";
import { db } from "@/db";
import { BASE_URL } from "./config";
import { invite, user } from "@/db/schema";
import { generateInviteToken, hashInviteToken } from "@/lib/invite/token";
import { todayInSaoPaulo } from "@/lib/profile/age";
import type { Restriction } from "@/lib/schemas/profile";
import { CATALOG } from "@/lib/training/catalog";
import { isAlwaysAvailable } from "@/lib/training/equipment";
import type { TrainingDays } from "@/lib/training/types";
import { WEEKDAYS, weekdayOf } from "@/lib/training/weekdays";
import { saveEquipmentAnswers } from "@/server/equipment";
import { completeSetup, saveProfile } from "@/server/profile";
import { createCredentialUser } from "@/server/users";

export const E2E_PASSWORD = "senha-e2e-12345";
export const E2E_DOMAIN = "@example.test";

let counter = 0;
export function uniqueEmail(prefix: string): string {
  counter += 1;
  return `e2e-${prefix}-${Date.now()}-${counter}${E2E_DOMAIN}`;
}

export function adminEmail(): string {
  const email = process.env.E2E_ADMIN_EMAIL;
  if (!email) throw new Error("global setup did not run");
  return email;
}

/** Birth date that makes someone exactly `age` years old today (Sao Paulo calendar). */
export function birthDateForAge(age: number): string {
  const [year, month, day] = todayInSaoPaulo().split("-").map(Number) as [number, number, number];
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${year - age}-${pad(month)}-${pad(Math.min(day, 28))}`;
}

/**
 * `count` consecutive weekdays starting today, so the test user has a workout and meals on the
 * Hoje screen whatever day the tests run (Saturday and Sunday included).
 */
export function weekdaysIncludingToday(count: number): number[] {
  const today = weekdayOf(todayInSaoPaulo());
  return Array.from({ length: count }, (_, i) => ((today - 1 + i) % 7) + 1).sort((a, b) => a - b);
}

/** Portuguese name of a weekday (the accessible name of its button in the routine step). */
export const weekdayName = (day: number) => WEEKDAYS.find((d) => d.value === day)?.long ?? "";

/** The owner from docs/escopo.md 5.1: man, 42, 65 kg, 165 cm, moderate activity, waist 91 cm. */
export const OWNER = {
  weight: "65",
  height: "165",
  waist: "91",
  age: 42,
};

export type SeedOptions = {
  /**
   * "done" (default): finished setup. "diet": equipment answered, diet step pending.
   * "equipment": profile saved, equipment step pending. "none": brand new.
   */
  setup?: "done" | "diet" | "equipment" | "none";
  /** Training days per week; the days start today (see weekdaysIncludingToday). */
  trainingDays?: TrainingDays;
  /** Exact training weekdays (1 = Monday ... 7 = Sunday); wins over `trainingDays`. */
  trainingWeekdays?: number[];
  minutes?: number;
  /** Equipment the gym does not have, answered during the setup. */
  unavailable?: string[];
  /** Restrictions marked in the profile (default: knee and shoulder, the owner of the scope). */
  restrictions?: Restriction[];
};

/** Creates a user. By default it gets a finished setup, so it skips the first-time wizard. */
export async function seedUser(
  email: string,
  role: "admin" | "user" = "user",
  options: SeedOptions = {},
) {
  const userId = await createCredentialUser({
    name: "Pessoa E2E",
    email,
    password: E2E_PASSWORD,
    role,
  });
  const setup = options.setup ?? "done";
  if (setup === "none") return userId;
  await saveProfile(userId, {
    sex: "male",
    birthDate: birthDateForAge(OWNER.age),
    heightCm: 165,
    weightKg: 65,
    waistCm: 91,
    activityFactor: 1.55,
    restrictions: options.restrictions ?? ["knee", "shoulder"],
    trainingWeekdays: options.trainingWeekdays ?? weekdaysIncludingToday(options.trainingDays ?? 5),
    minutesPerSession: options.minutes ?? 60,
    goal: "recomposition",
  });
  if (setup === "equipment") return userId;
  if (setup === "diet") {
    const askable = [...new Set(CATALOG.map((e) => e.equipment))].filter(
      (e) => !isAlwaysAvailable(e),
    );
    await saveEquipmentAnswers(userId, Object.fromEntries(askable.map((e) => [e, true])));
    return userId;
  }
  if (options.unavailable?.length) {
    await saveEquipmentAnswers(
      userId,
      Object.fromEntries(options.unavailable.map((equipment) => [equipment, false])),
    );
  }
  await completeSetup(userId);
  return userId;
}

/**
 * Answers the equipment questions (step 5) until the diet step (step 6) shows up.
 * Equipment whose label contains one of `noFor` gets "Não", everything else "Sim". After a "Não"
 * the substitution is shown first; "Continuar" moves on to the next question.
 */
export async function answerEquipment(page: Page, noFor: string[] = []) {
  const question = page.getByTestId("equipment-question");
  const review = page.getByTestId("substitution-review");
  const dietStep = page.getByText("Refeição 1 de 4");
  for (;;) {
    await expect(question.or(dietStep).or(review)).toBeVisible();
    if (await dietStep.isVisible()) return;
    if (await review.isVisible()) {
      await page.getByRole("button", { name: "Continuar", exact: true }).click();
      await expect(review).toHaveCount(0);
      continue;
    }
    const text = await question.innerText();
    const no = noFor.some((label) => text.includes(label));
    await page.getByRole("button", { name: no ? "Não" : "Sim", exact: true }).click();
    await expect(async () => {
      const now = (await question.count()) > 0 ? await question.innerText() : null;
      expect(now !== text || (await dietStep.isVisible()) || (await review.isVisible())).toBe(true);
    }).toPass();
  }
}

/** Adds foods to the meal on screen, by the name on the "common foods" buttons. */
export async function addFoods(page: Page, names: string[]) {
  for (const name of names) {
    await page.getByRole("button", { name: "Adicionar alimento" }).click();
    await page.getByRole("button", { name: name, exact: true }).click();
  }
}

/** Step 6 with a simple day; the breakfast is the owner's (1 ovo, 1 pão de forma, 1 fruta, café com leite). */
export async function registerSimpleDiet(page: Page) {
  await expect(page.getByText("Refeição 1 de 4")).toBeVisible();
  await addFoods(page, [
    "Ovo cozido",
    "Pão de forma",
    "Banana prata",
    "Café (sem açúcar)",
    "Leite de vaca integral",
  ]);
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("Refeição 2 de 4")).toBeVisible();
  await addFoods(page, ["Arroz branco cozido", "Feijão carioca cozido", "Filé de frango grelhado"]);
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("Refeição 3 de 4")).toBeVisible();
  await addFoods(page, ["Iogurte natural"]);
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("Refeição 4 de 4")).toBeVisible();
  await addFoods(page, ["Arroz branco cozido", "Ovo frito"]);
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByRole("heading", { name: "Seu plano" })).toBeVisible();
}

/** The summary's tabs: "Treino" (first) and "Refeições". */
export async function openSummaryTab(page: Page, name: "Treino" | "Refeições"): Promise<void> {
  await page.getByRole("tab", { name }).click();
  await expect(page.getByRole("tab", { name })).toHaveAttribute("aria-selected", "true");
}

/** The summary's start button, on the "Refeições" tab (with the suggested menu when there is one). */
export async function startFromSummary(page: Page) {
  await openSummaryTab(page, "Refeições");
  await page
    .getByRole("button", { name: /^(Usar o cardápio sugerido|Começar)$/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/hoje$/);
}

export async function finishSetup(page: Page, noFor: string[] = []) {
  await answerEquipment(page, noFor);
  await registerSimpleDiet(page);
  await startFromSummary(page);
}

/** Walks the first-time setup (steps 1 to 4) and stops on the profile recommendation. */
export async function fillSetupUntilGoal(page: Page, opts: { waist?: string } = {}) {
  await page.getByRole("button", { name: "Masculino" }).click();
  await page.getByLabel("Data de nascimento").fill(birthDateForAge(OWNER.age));
  await page.getByLabel("Altura (cm)").fill(OWNER.height);
  await page.getByLabel("Peso (kg)").fill(OWNER.weight);
  await page.getByLabel("Cintura (cm)").fill(opts.waist ?? OWNER.waist);
  await page.getByRole("button", { name: /^Moderado/ }).click();
  await page.getByRole("button", { name: "Continuar" }).click();

  await page.getByRole("button", { name: "Joelho" }).click();
  await page.getByRole("button", { name: "Ombro" }).click();
  await page.getByRole("button", { name: "Continuar" }).click();

  for (const day of weekdaysIncludingToday(5)) {
    await page.getByRole("button", { name: weekdayName(day), exact: true }).click();
  }
  await page.getByRole("button", { name: "Continuar" }).click();
}

export async function cleanupE2eData() {
  await db.delete(user).where(like(user.email, `e2e-%${E2E_DOMAIN}`));
}

/** Inserts an invite directly, so tests can build states the UI cannot (e.g. expired). */
export async function seedInvite(createdByEmail: string, opts: { hoursAgo: number }) {
  const [creator] = await db.query.user.findMany({
    where: (u, { eq }) => eq(u.email, createdByEmail),
    limit: 1,
  });
  if (!creator) throw new Error("creator not found");
  const token = generateInviteToken();
  const createdAt = new Date(Date.now() - opts.hoursAgo * 3600_000);
  await db.insert(invite).values({
    id: crypto.randomUUID(),
    tokenHash: hashInviteToken(token),
    createdBy: creator.id,
    createdAt,
    expiresAt: new Date(createdAt.getTime() + 24 * 3600_000),
  });
  return token;
}

/** Hides the monthly photo popup for this page, so it does not cover the screens other tests drive. */
export async function skipPhotoPrompt(page: Page) {
  await page.addInitScript(() => sessionStorage.setItem("photo-prompt-skipped", "1"));
}

export async function login(page: Page, email: string, password = E2E_PASSWORD) {
  await skipPhotoPrompt(page);
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
}

export async function loginAndWait(page: Page, email: string) {
  await login(page, email);
  await expect(page).toHaveURL(/\/hoje$/);
}

export async function logout(page: Page) {
  await page.getByRole("link", { name: "Perfil" }).click();
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/login$/);
}

/** Creates an invite through the Administração screen and returns its link. */
export async function createInviteViaUi(page: Page): Promise<string> {
  await page.goto("/perfil/administracao");
  await page.getByRole("button", { name: "Gerar convite" }).click();
  const link = await page.getByTestId("invite-link").inputValue();
  expect(link).toContain("/convite/");
  return link;
}

/** Same phone profile as the configured project, for extra browser contexts (one per person). */
export const phoneContext = {
  ...devices["Pixel 7"],
  baseURL: BASE_URL,
  locale: "pt-BR",
};

export async function freshPage(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext(phoneContext)).newPage();
  await skipPhotoPrompt(page);
  return page;
}

export async function newAdminPage(browser: Browser): Promise<Page> {
  const page = await freshPage(browser);
  await loginAndWait(page, adminEmail());
  return page;
}

export const INVALID_INVITE = "Convite inválido ou expirado. Peça um novo ao administrador.";

/** Cards are always open now (no arrow); kept so older tests read the same. Returns the card. */
export async function openCard(card: Locator): Promise<Locator> {
  return card;
}

/** Cards are always open now; nothing to do. */
export async function openAllCards(scope: Locator): Promise<void> {
  await expect(scope.first()).toBeVisible();
}

/** On Plano: switches to the "Cardápio" tab. */
export async function openMenuTab(page: Page): Promise<void> {
  await page
    .getByRole("navigation", { name: "Seções do plano" })
    .getByRole("link", { name: "Cardápio" })
    .click();
  await expect(page).toHaveURL(/aba=cardapio/);
}
