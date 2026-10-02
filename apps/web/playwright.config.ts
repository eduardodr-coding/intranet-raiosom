import { defineConfig } from '@playwright/test';

/**
 * Testes e2e contra o front em modo demonstração (fixtures, sem API).
 * Usa o Chrome instalado na máquina; em CI sem Chrome, rode `pnpm exec playwright install
 * chromium` e defina PLAYWRIGHT_CHANNEL=chromium.
 */
const porta = Number(process.env.E2E_PORT ?? 3000);

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'line' : 'list',
  use: {
    baseURL: `http://localhost:${porta}`,
    channel: process.env.PLAYWRIGHT_CHANNEL ?? 'chrome',
    locale: 'pt-BR',
    colorScheme: 'light',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
  ],
  webServer: {
    command: `pnpm exec next dev --port ${porta}`,
    url: `http://localhost:${porta}`,
    reuseExistingServer: !process.env.CI,
    env: { INTRANET_DEMO: '1' },
    timeout: 120_000,
  },
});
