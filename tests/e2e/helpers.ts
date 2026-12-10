import { expect, type Page } from "@playwright/test";

/** Sem o aviso de analítica por cima (há um teste próprio para ele). */
export async function skipConsentBanner(page: Page, value: "granted" | "denied" = "denied") {
  await page.addInitScript((v) => localStorage.setItem("np-analytics-consent", v), value);
}

export interface QuizChoices {
  age?: string;
  height?: string;
  weight?: string;
  name?: string;
}

/**
 * Responde ao quiz até ao resultado: escolhe a primeira opção de cada pergunta
 * e preenche os campos com os valores dados.
 */
export async function completeQuiz(page: Page, c: QuizChoices = {}) {
  await page.goto("/quiz");
  for (let i = 0; i < 25; i++) {
    if (/\/resultado/.test(page.url())) return;
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toBeVisible();
    // Lido antes de responder: o passo pode mudar logo a seguir ao clique.
    const before = (await heading.textContent()) ?? "";
    if (await page.locator("#quiz-age").isVisible()) {
      await page.locator("#quiz-age").selectOption(c.age ?? "48");
    } else if (await page.locator("#quiz-height").isVisible()) {
      await page.locator("#quiz-height").fill(c.height ?? "165");
      await page.locator("#quiz-weight").fill(c.weight ?? "72");
      await page.getByRole("button", { name: "Continuar" }).click();
    } else if (await page.locator("#quiz-name").isVisible()) {
      await page.locator("#quiz-name").fill(c.name ?? "Ana");
      await page.locator("#quiz-email").fill("ana@exemplo.pt");
      await page.locator('input[name="terms"]').check();
      await page.locator('input[name="health"]').check();
      await page.getByRole("button", { name: "Ver o meu plano" }).click();
      await page.waitForURL(/\/resultado/);
      return;
    } else if (await page.getByRole("checkbox").first().isVisible().catch(() => false)) {
      const options = page.getByRole("checkbox");
      await options.first().click();
      await page.getByRole("button", { name: "Continuar" }).click();
    } else if (await page.getByRole("radio").first().isVisible().catch(() => false)) {
      await page.getByRole("radio").and(page.locator(":not([disabled])")).first().click();
    } else if (await page.getByRole("button", { name: "Continuar" }).isVisible().catch(() => false)) {
      await page.getByRole("button", { name: "Continuar" }).click();
    }
    // Passo seguinte (ou o ecrã "a preparar", que avança sozinho).
    await expect(heading).not.toHaveText(before, { timeout: 12_000 });
  }
  throw new Error("O quiz não chegou ao resultado.");
}
