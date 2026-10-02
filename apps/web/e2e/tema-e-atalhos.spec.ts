import { expect, test } from '@playwright/test';

/** URLs oficiais (fixtures do modo demonstração = seed de produção). */
const ATALHOS_EXTERNOS = {
  webmail: 'https://webmail-seguro.com.br/',
  pacs: 'https://pacs.raiosom.com.br/',
  chamados: 'https://raiosom.com.br/chamados/',
  nc: 'https://raiosom.com.br/nao-conformidade/',
  etica: 'https://raiosom.com.br/canal-de-etica/',
  treinamentos: 'https://raiosom.com.br/portal_treinamento/index.html',
};
const ATALHOS_INTERNOS = {
  convenios: '/convenios',
  'corpo-clinico': '/corpo-clinico',
  ramais: '/ramais',
};

test.describe('tema', () => {
  test('Sistema: abre no tema do aparelho e acompanha a troca ao vivo', async ({ page }) => {
    await page.goto('/');
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-theme', 'light');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(html).toHaveAttribute('data-theme', 'light');
  });

  test('sem flash: antes de qualquer JS, o CSS já pinta no tema do aparelho', async ({
    browser,
  }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, colorScheme: 'dark' });
    const page = await ctx.newPage();
    await page.goto('/');
    const fundo = await page.evaluate(
      () => getComputedStyle(document.documentElement).backgroundColor,
    );
    expect(fundo).toBe('rgb(12, 17, 32)'); // --bg do tema escuro
    await ctx.close();
  });

  test('escolha pelo cabeçalho vai para o cookie e o servidor já renderiza nela', async ({
    page,
    context,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Alterar tema/ }).click();
    await page.getByRole('radio', { name: 'Escuro' }).click();

    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await expect
      .poll(async () => (await context.cookies()).find((c) => c.name === 'rs_tema')?.value)
      .toBe('dark');

    // O HTML do servidor já sai escuro (sem depender do JS do cliente).
    const doServidor = await (await page.request.get('/')).text();
    expect(doServidor).toMatch(/<html[^>]*data-theme="dark"/);

    // O cookie manda: um localStorage antigo deste navegador não ganha dele.
    await page.evaluate(() => localStorage.setItem('theme', 'light'));
    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'dark');

    // Voltar para Sistema segue o aparelho (claro neste teste).
    await page.getByRole('button', { name: /Alterar tema/ }).click();
    await page.getByRole('radio', { name: 'Sistema' }).click();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect
      .poll(async () => (await context.cookies()).find((c) => c.name === 'rs_tema')?.value)
      .toBe('system');
  });

  test('seletor funciona só pelo teclado', async ({ page }) => {
    await page.goto('/');
    const gatilho = page.getByRole('button', { name: /Alterar tema/ });
    await gatilho.focus();
    await page.keyboard.press('Enter');
    const sistema = page.getByRole('radio', { name: 'Sistema' });
    await expect(sistema).toBeFocused();
    await expect(sistema).toHaveAttribute('aria-checked', 'true');

    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio', { name: 'Claro' })).toBeFocused();
    await expect(page.getByRole('radio', { name: 'Claro' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await page.keyboard.press('Escape');
    await expect(page.getByRole('radiogroup', { name: 'Tema' })).toHaveCount(0);
    await expect(gatilho).toBeFocused();
  });
});

test.describe('acesso rápido e sistemas externos', () => {
  test('9 atalhos ativos com os endereços certos, nos dois temas', async ({ page }) => {
    await page.goto('/');
    const grade = page.getByRole('region', { name: 'Acesso rápido' });
    await expect(grade.getByRole('listitem')).toHaveCount(9);
    await expect(grade.locator('[aria-disabled="true"]')).toHaveCount(0);

    for (const tema of ['Claro', 'Escuro'] as const) {
      await page.getByRole('button', { name: /Alterar tema/ }).click();
      await page.getByRole('radio', { name: tema }).click();

      for (const [chave, url] of Object.entries(ATALHOS_EXTERNOS)) {
        const link = grade.locator(`a[data-atalho="${chave}"]`);
        await expect(link).toHaveAttribute('href', url);
        await expect(link).toHaveAttribute('target', '_blank');
        await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      }
      for (const [chave, href] of Object.entries(ATALHOS_INTERNOS)) {
        await expect(grade.locator(`a[data-atalho="${chave}"]`)).toHaveAttribute('href', href);
      }
    }

    await expect(grade.locator('a[data-atalho="chamados"]')).toHaveText(/^Chamados/);
    await expect(grade.locator('a[data-atalho="treinamentos"]')).toContainText(
      'Portal de Treinamentos',
    );
    await expect(page.getByText(/chamados ti/i)).toHaveCount(0);
  });

  test('Serviços lista os 6 sistemas abrindo em nova aba', async ({ page }) => {
    await page.goto('/servicos');
    for (const url of Object.values(ATALHOS_EXTERNOS)) {
      const link = page.locator(`main a[href="${url}"]`);
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
    await expect(page.getByText('Endereço ainda não configurado no painel.')).toHaveCount(0);
  });

  test('Portal de Treinamentos aparece na busca global', async ({ page }) => {
    await page.goto('/busca?q=treinamentos');
    const grupo = page.getByRole('heading', { name: /Sistemas/ });
    await expect(grupo).toBeVisible();
    await expect(page.locator(`main a[href="${ATALHOS_EXTERNOS.treinamentos}"]`)).toContainText(
      'Portal de Treinamentos',
    );

    // Busca rápida (Ctrl+K) também acha pelo resumo. O atalho só existe depois da hidratação.
    const campo = page.getByRole('combobox', { name: 'O que você procura?' });
    await expect(async () => {
      await page.keyboard.press('Control+k');
      await expect(campo).toBeVisible({ timeout: 1000 });
    }).toPass();
    await campo.fill('cursos');
    await expect(page.getByRole('option', { name: /Portal de Treinamentos/ })).toBeVisible();
  });
});
