import { defineConfig, devices } from "@playwright/test";

/**
 * Testes dos fluxos críticos no navegador (secção 16, fase 7).
 * Correm contra o build de produção. Sem base de dados configurada, cobrem tudo o que não
 * precisa de conta (funil, páginas públicas, proteção das áreas privadas, acessibilidade).
 * Para usar um servidor já a correr: E2E_BASE_URL=http://localhost:3000 npm run e2e
 */
const PORT = 3200;
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    locale: "pt-PT",
    trace: "off",
  },
  projects: [
    { name: "telemovel", use: { ...devices["Pixel 7"] } },
    { name: "computador", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: `npm run build && npx next start -p ${PORT}`, url: baseURL, timeout: 240_000, reuseExistingServer: true },
});
