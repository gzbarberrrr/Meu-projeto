import { expect, test } from "@playwright/test";
import { completeQuiz, skipConsentBanner } from "./helpers";

test.beforeEach(async ({ page }) => skipConsentBanner(page));

test("landing page leva ao quiz e mostra o aviso legal", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("A NutriPhase dá informação geral de bem-estar e não substitui aconselhamento médico.").first()).toBeVisible();
  await page.getByRole("link", { name: /quiz|começar|plano/i }).first().click();
  await expect(page).toHaveURL(/\/quiz/);
});

test("quiz completo até ao resultado e à escolha do plano", async ({ page }) => {
  await completeQuiz(page, { name: "Ana" });
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Ana");
  await page.getByRole("link", { name: /plano|continuar|começar/i }).first().click();
  await expect(page).toHaveURL(/\/planos/);
  await expect(page.getByText("Anual").first()).toBeVisible();
  await expect(page.getByText("Mensal").first()).toBeVisible();
  // Sem Stripe configurado: uma mensagem calma em vez de um erro.
  await page.getByRole("button", { name: "Continuar para o pagamento" }).click();
  await expect(page.getByText("O pagamento ainda não está ligado. Tenta outra vez mais tarde.")).toBeVisible();
});

test("menores de 18 anos não conseguem concluir o quiz", async ({ page }) => {
  await page.goto("/quiz");
  await page.locator("#quiz-age").selectOption("under18");
  await expect(page.getByRole("heading", { name: "Esta app é para mulheres adultas" })).toBeVisible();
  await expect(page.locator("#quiz-age")).toHaveCount(0);
});

test("o quiz guarda o progresso no aparelho", async ({ page }) => {
  await page.goto("/quiz");
  await page.locator("#quiz-age").selectOption("52");
  await expect(page.getByRole("heading", { name: "Como descreves a tua fase?" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Como descreves a tua fase?" })).toBeVisible();
});

test("com IMC abaixo de 20, perder peso fica bloqueado", async ({ page }) => {
  await page.goto("/quiz");
  for (let i = 0; i < 12; i++) {
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const title = await page.getByRole("heading", { level: 1 }).textContent();
    if (title?.includes("objetivo principal")) break;
    if (await page.locator("#quiz-age").isVisible()) await page.locator("#quiz-age").selectOption("50");
    else if (await page.locator("#quiz-height").isVisible()) {
      await page.locator("#quiz-height").fill("170");
      await page.locator("#quiz-weight").fill("54");
      await page.getByRole("button", { name: "Continuar" }).click();
    } else if (await page.getByRole("checkbox").first().isVisible().catch(() => false)) {
      await page.getByRole("checkbox").first().click();
      await page.getByRole("button", { name: "Continuar" }).click();
    } else if (await page.getByRole("radio").first().isVisible().catch(() => false)) await page.getByRole("radio").first().click();
    else await page.getByRole("button", { name: "Continuar" }).click();
    await expect(page.getByRole("heading", { level: 1 })).not.toHaveText(title ?? "");
  }
  await expect(page.getByText(/perder peso não é o melhor caminho agora/)).toBeVisible();
  await expect(page.getByRole("radio", { name: "Perder peso" })).toHaveCount(0);
  await expect(page.getByRole("radio").first()).toBeVisible();
});

test("pt-BR: o quiz trata por você", async ({ page }) => {
  await page.goto("/pt-BR/quiz");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/você/i);
});
