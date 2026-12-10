import { expect, test } from "@playwright/test";
import { skipConsentBanner } from "./helpers";
import { findEnglishWords, findForbiddenPhrases } from "../../src/lib/content/language-rules";

test.beforeEach(async ({ page }) => skipConsentBanner(page));

const HOME = [
  { path: "/en", lang: "en", title: "Feel like yourself again.", cta: "Find my plan" },
  { path: "/fr", lang: "fr", title: "Vous retrouver.", cta: "Découvrir mon programme" },
  { path: "/it", lang: "it", title: "Tornare a sentirti te stessa.", cta: "Scopri il mio piano" },
  { path: "/es", lang: "es", title: "Vuelve a sentirte tú.", cta: "Descubrir mi plan" },
] as const;

for (const { path, lang, title, cta } of HOME) {
  test(`página inicial em ${lang}: título, idioma da página e botão para o quiz`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    // As imagens da app também estão traduzidas.
    await expect(page.getByRole("img", { name: /NutriPhase/ }).first()).toBeVisible();
    await page.getByRole("link", { name: cta }).first().click();
    await expect(page).toHaveURL(new RegExp(`${path}/quiz`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
}

test("o seletor de idioma no cabeçalho muda a página para o idioma escolhido", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Voltar a sentir-te tu.");
  await page.getByRole("banner").getByLabel("Idioma").selectOption("fr");
  await expect(page).toHaveURL(/\/fr$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Vous retrouver.");
  await page.getByRole("banner").getByLabel("Langue").selectOption("pt-PT");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Voltar a sentir-te tu.");
});

test("quiz em italiano mostra as perguntas em italiano", async ({ page }) => {
  await page.goto("/it/quiz");
  await expect(page.getByRole("heading", { name: "Quanti anni hai?" })).toBeVisible();
});

test("francês, italiano e espanhol sem palavras em inglês nem expressões proibidas", async ({ page }) => {
  for (const [path, lang] of [["/fr", "fr"], ["/it", "it"], ["/es", "es"], ["/fr/planos", "fr"], ["/es/quiz", "es"]] as const) {
    await page.goto(path);
    const text = await page.locator("body").innerText();
    expect(findEnglishWords(text), path).toEqual([]);
    expect(findForbiddenPhrases(text, lang), path).toEqual([]);
  }
});
