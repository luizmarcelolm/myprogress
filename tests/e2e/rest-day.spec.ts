import { expect, test } from "@playwright/test";
import { todayInSaoPaulo } from "@/lib/profile/age";
import { weekdayOf } from "@/lib/training/weekdays";
import { OWNER_MENU, seedMenu } from "./diet-helpers";
import { freshPage, loginAndWait, seedUser, uniqueEmail, weekdaysIncludingToday } from "./helpers";

/** Five training weekdays that leave today out: today is a rest day. */
function weekdaysWithoutToday(): number[] {
  const today = weekdayOf(todayInSaoPaulo());
  return [1, 2, 3, 4, 5, 6, 7].filter((d) => d !== today).slice(0, 5);
}

test.describe("dias de treino e descanso escolhidos no perfil", () => {
  test("no dia de descanso a tela Hoje não mostra o treino nem as refeições", async ({
    browser,
  }) => {
    const email = uniqueEmail("restday");
    const userId = await seedUser(email, "user", { trainingWeekdays: weekdaysWithoutToday() });
    await seedMenu(userId, OWNER_MENU);
    const page = await freshPage(browser);
    await loginAndWait(page, email);

    await expect(page.getByTestId("rest-day")).toHaveText("Hoje é dia de descanso.");
    await expect(page.getByTestId("workout-card")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Iniciar treino" })).toHaveCount(0);
    await expect(page.getByTestId("today-breakfast")).toHaveCount(0);
    await expect(page.getByTestId("no-menu")).toHaveCount(0);
  });

  test("no dia de treino a tela Hoje mostra o treino e as refeições", async ({ browser }) => {
    const email = uniqueEmail("trainday");
    const userId = await seedUser(email, "user", { trainingWeekdays: weekdaysIncludingToday(5) });
    await seedMenu(userId, OWNER_MENU);
    const page = await freshPage(browser);
    await loginAndWait(page, email);

    await expect(page.getByTestId("workout-card")).toBeVisible();
    await expect(page.getByTestId("today-breakfast")).toBeVisible();
    await expect(page.getByTestId("rest-day")).toHaveCount(0);
  });
});
