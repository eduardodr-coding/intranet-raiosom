import { defineConfig } from '@playwright/test';

/**
 * Testes e2e contra o front em modo demonstração (fixtures, sem API).
 * Usa o Chrome instalado na máquina; em CI sem Chrome, rode `pnpm exec playwright install
 * chromium` e defina PLAYWRIGHT_CHANNEL=chromium.
 *
 * Dois servidores: o principal (chat ligado) e um segundo com INTRANET_CHAT=0, na porta
 * seguinte e com a própria pasta de build, só para e2e/sem-chat.spec.ts.
 */
const porta = Number(process.env.E2E_PORT ?? 3000);
const portaSemChat = porta + 1;
const SEM_CHAT = /sem-chat\.spec\.ts/;

export default defineConfig({
  testDir: './e2e',
  // O servidor de desenvolvimento compila cada rota na primeira visita: os primeiros testes de uma
  // execução a frio precisam de mais folga que os demais.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'line' : 'list',
  use: {
    baseURL: `http://localhost:${porta}`,
    channel: process.env.PLAYWRIGHT_CHANNEL ?? 'chrome',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    colorScheme: 'light',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      testIgnore: SEM_CHAT,
      use: { viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'mobile',
      testIgnore: SEM_CHAT,
      use: { viewport: { width: 390, height: 844 }, hasTouch: true },
    },
    {
      name: 'sem-chat',
      testMatch: SEM_CHAT,
      use: { baseURL: `http://localhost:${portaSemChat}`, viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: [
    {
      command: `pnpm exec next dev --port ${porta}`,
      url: `http://localhost:${porta}`,
      reuseExistingServer: !process.env.CI,
      env: { INTRANET_DEMO: '1', INTRANET_CHAT: '1' },
      timeout: 120_000,
    },
    {
      command: `pnpm exec next dev --port ${portaSemChat}`,
      url: `http://localhost:${portaSemChat}`,
      reuseExistingServer: !process.env.CI,
      env: { INTRANET_DEMO: '1', INTRANET_CHAT: '0', NEXT_DIST_DIR: '.next-sem-chat' },
      timeout: 120_000,
    },
  ],
});
