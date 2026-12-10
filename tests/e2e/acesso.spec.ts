import { expect, test } from "@playwright/test";
import { skipConsentBanner } from "./helpers";

test.beforeEach(async ({ page }) => skipConsentBanner(page));

for (const path of ["/hoje", "/comer", "/mexer", "/sentir", "/eu", "/pergunta", "/admin", "/eu/aprender"]) {
  test(`sem sessão, ${path} leva a "Entrar" e volta depois`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(new RegExp(`/entrar\\?seguinte=${encodeURIComponent(path).replace(/\//g, "%2F")}`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
}

test("as tarefas agendadas e as APIs privadas recusam pedidos sem autorização", async ({ request }) => {
  for (const path of ["/api/cron/emails", "/api/cron/planos", "/api/cron/relatorio", "/api/cron/notificacoes", "/api/cron/limpeza"]) {
    expect((await request.get(path)).status(), path).toBe(401);
  }
  expect([401, 403, 503]).toContain((await request.get("/api/relatorio-medico")).status());
  expect([401, 403, 503]).toContain((await request.get("/api/conta/exportar")).status());
  expect([401, 403]).toContain((await request.post("/api/assistente", { data: { message: "olá" } })).status());
});

test("convite inválido: mensagem calma e caminho para conhecer a app", async ({ page }) => {
  await page.goto("/convite/NAOEXISTE");
  await expect(page.getByText(/Este convite já não é válido/)).toBeVisible();
});

test("a ligação de convite guarda o código e segue para o quiz", async ({ page, context }) => {
  await page.goto("/api/convite?c=abcdef23");
  await expect(page).toHaveURL(/\/quiz$/);
  const cookie = (await context.cookies()).find((c) => c.name === "np_ref");
  expect(cookie?.value).toBe("ABCDEF23");
  expect(cookie?.httpOnly).toBe(true);
});

test("página inexistente em português, com caminho de volta", async ({ page }) => {
  const res = await page.goto("/pagina-que-nao-existe");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("link").first()).toBeVisible();
});

test("aviso de analítica: nada fica ligado até a pessoa escolher", async ({ browser }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto("/");
  const banner = page.getByRole("region", { name: "Podemos medir a utilização do site?" });
  await expect(banner).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("np-analytics-consent"))).toBeNull();
  await banner.getByRole("button", { name: "Recusar" }).click();
  await expect(banner).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem("np-analytics-consent"))).toBe("denied");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(banner).toBeHidden();
  await ctx.close();
});

test("robots.txt e sitemap existem e a app privada não é indexada", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain("Disallow: /hoje");
  expect((await request.get("/sitemap.xml")).status()).toBe(200);
  expect((await request.get("/qualquer.txt")).status()).toBe(404);
});
