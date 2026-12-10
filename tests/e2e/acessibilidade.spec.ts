import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { completeQuiz, skipConsentBanner } from "./helpers";
import { findEnglishWords, findForbiddenPhrases } from "../../src/lib/content/language-rules";

const PAGES = ["/", "/quiz", "/planos", "/entrar", "/registar", "/privacidade", "/termos", "/instalar", "/offline", "/convite/NAOEXISTE", "/pt-BR", "/pt-BR/quiz", "/pt-BR/planos", "/en", "/fr/quiz", "/it/planos", "/es/privacidade"];

/** WCAG 2.1 AA com o axe. */
async function axe(page: Page) {
  const r = await new AxeBuilder({ page: page as never }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`);
}

/** Texto visível com menos de 17px e alvos de toque com menos de 48px (secção 4). */
async function sizeProblems(page: Page) {
  return page.evaluate(() => {
    const problems: string[] = [];
    const visible = (el: Element) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none" && s.opacity !== "0";
    };
    const label = (el: Element) => `${el.tagName.toLowerCase()} "${(el.textContent ?? "").trim().slice(0, 40)}"`;
    // Texto
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set<Element>();
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const el = node.parentElement;
      if (!el || seen.has(el) || !(node.textContent ?? "").trim()) continue;
      seen.add(el);
      if (!visible(el) || el.closest("[aria-hidden='true'], script, style, noscript, nextjs-portal")) continue;
      const size = parseFloat(getComputedStyle(el).fontSize);
      if (size < 16.9) problems.push(`texto ${size}px: ${label(el)}`);
    }
    // Alvos de toque
    for (const el of document.querySelectorAll("a[href], button, select, textarea, input:not([type=hidden]), [role=button], [role=radio], [role=checkbox], [role=switch], [role=tab]")) {
      if (!visible(el) || el.closest("nextjs-portal")) continue;
      // Exceções da WCAG 2.5.8: ligações no meio de uma frase, e caixas dentro de uma etiqueta grande.
      const parent = el.parentElement;
      if (el.tagName === "A" && parent && ["P", "LI", "SPAN"].includes(parent.tagName) && (parent.textContent ?? "").trim() !== (el.textContent ?? "").trim()) continue;
      const host = el.matches("input[type=checkbox], input[type=radio]") ? (el.closest("label") ?? el) : el;
      const r = host.getBoundingClientRect();
      if (r.height < 47.5 || r.width < 47.5) problems.push(`alvo ${Math.round(r.width)}x${Math.round(r.height)}: ${label(host)}`);
    }
    return problems;
  });
}

test.beforeEach(async ({ page }) => skipConsentBanner(page));

for (const path of PAGES) {
  test(`acessibilidade e tamanhos: ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    expect(await axe(page)).toEqual([]);
    expect(await sizeProblems(page)).toEqual([]);
  });
}

test("acessibilidade e tamanhos: resultado do quiz", async ({ page }) => {
  await completeQuiz(page);
  await page.waitForLoadState("networkidle");
  expect(await axe(page)).toEqual([]);
  expect(await sizeProblems(page)).toEqual([]);
});

test("modo escuro: contraste AA", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  for (const path of ["/", "/quiz", "/planos"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    expect(await axe(page), path).toEqual([]);
  }
});

test("nenhuma palavra em inglês nem expressão proibida no que aparece no ecrã", async ({ page }) => {
  for (const path of ["/", "/quiz", "/planos", "/entrar", "/registar", "/privacidade", "/termos", "/instalar", "/pt-BR", "/pt-BR/planos"]) {
    await page.goto(path);
    const text = await page.locator("body").innerText();
    // Nomes de marcas e de lojas aparecem tal como são (Apple Pay, Google Pay, MB WAY, Safari, Chrome).
    const words = findEnglishWords(text).filter((w) => !["share"].includes(w) || !/Partilhar|Compartilhar/.test(text));
    expect(words, path).toEqual([]);
    expect(findForbiddenPhrases(text), path).toEqual([]);
  }
});

test("navegação só com o teclado: o primeiro Tab mostra o atalho para o conteúdo e o foco é visível", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium");
  await page.goto("/");
  await page.keyboard.press("Tab");
  const focused = page.locator(":focus");
  await expect(focused).toBeVisible();
  const outline = await focused.evaluate((el) => {
    const s = getComputedStyle(el);
    return s.outlineStyle !== "none" || s.boxShadow !== "none";
  });
  expect(outline).toBe(true);
});
