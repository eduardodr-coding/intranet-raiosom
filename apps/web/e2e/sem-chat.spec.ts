import { expect, test } from '@playwright/test';
import { comoConta } from './ajuda';

/** Roda no servidor com INTRANET_CHAT=0 (projeto "sem-chat" do playwright.config.ts). */
test.beforeEach(async ({ context, baseURL }) => {
  await comoConta(context, baseURL, 'funcionario');
});

test('desktop: sem Chat na barra lateral, sem janela Mensagens', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Principal' });
  await expect(nav.getByRole('link', { name: 'Ramais e Contatos' })).toBeVisible();
  await expect(nav.locator('a[href="/chat"]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Mensagens/ })).toHaveCount(0);
});

test('celular: a barra inferior troca Chat por Médicos', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const abas = page.getByRole('navigation', { name: 'Navegação' });
  await expect(abas.getByRole('link', { name: 'Médicos' })).toBeVisible();
  await expect(abas.locator('a[href="/chat"]')).toHaveCount(0);
});

test('Ctrl+K não oferece o Chat', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Control+k');
  const campo = page.getByRole('combobox', { name: 'O que você procura?' });
  await expect(campo).toBeFocused();
  await campo.fill('chat');
  await expect(page.getByRole('option', { name: 'Chat', exact: true })).toHaveCount(0);
});

for (const rota of ['/chat', '/chat/qualquer-conversa']) {
  test(`${rota} responde 404`, async ({ page }) => {
    const resposta = await page.goto(rota);
    expect(resposta?.status()).toBe(404);
  });
}
