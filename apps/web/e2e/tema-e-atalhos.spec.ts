import { type BrowserContext, expect, type Page, test } from '@playwright/test';
import { comoConta } from './ajuda';

/** URLs oficiais (fixtures do modo demonstração = seed de produção). */
const ATALHOS_EXTERNOS = {
  webmail: 'https://webmail-seguro.com.br/',
  pacs: 'https://pacs.raiosom.com.br/',
  chamados: 'https://raiosom.com.br/chamados/',
  nc: 'https://raiosom.com.br/nao-conformidade/',
  etica: 'https://sites.google.com/view/canal-de-etica-raio-som/in%C3%ADcio',
  treinamentos: 'https://raiosom.com.br/portal_treinamento/index.html',
};
const ATALHOS_INTERNOS = {
  convenios: '/convenios',
  'corpo-clinico': '/corpo-clinico',
  ramais: '/ramais',
};

const alternar = (page: Page) => page.getByRole('button', { name: /^Ativar modo (claro|escuro)$/ });
const cookieTema = async (context: BrowserContext) =>
  (await context.cookies()).find((c) => c.name === 'rs_tema')?.value;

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

  test('com Sistema, o ícone do botão segue o modo do aparelho', async ({ browser }) => {
    for (const [esquema, rotulo, visivel, oculto] of [
      ['light', 'Ativar modo escuro', 'lucide-moon', 'lucide-sun'],
      ['dark', 'Ativar modo claro', 'lucide-sun', 'lucide-moon'],
    ] as const) {
      const ctx = await browser.newContext({ colorScheme: esquema });
      const page = await ctx.newPage();
      await page.goto('/');
      const botao = page.getByRole('button', { name: rotulo });
      await expect(botao).toHaveAttribute('title', rotulo);
      await expect(botao.locator(`svg.${visivel}`)).toBeVisible();
      await expect(botao.locator(`svg.${oculto}`)).toBeHidden();
      await ctx.close();
    }
  });

  test('um clique alterna claro/escuro, grava o cookie e o servidor já renderiza nele', async ({
    page,
    context,
  }) => {
    const erros: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning') erros.push(m.text());
    });
    await page.goto('/');
    const html = page.locator('html');

    await alternar(page).click();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByRole('button', { name: 'Ativar modo claro' })).toBeVisible();
    await expect.poll(() => cookieTema(context)).toBe('dark');

    // O HTML do servidor já sai escuro (sem depender do JS do cliente).
    const doServidor = await (await page.request.get('/')).text();
    expect(doServidor).toMatch(/<html[^>]*data-theme="dark"/);

    // Persiste ao recarregar, e o cookie manda sobre um localStorage antigo.
    await page.evaluate(() => localStorage.setItem('theme', 'light'));
    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('dark');

    await alternar(page).click();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect.poll(() => cookieTema(context)).toBe('light');

    expect(erros.filter((e) => /hydrat/i.test(e))).toEqual([]);
  });

  test('o botão funciona pelo teclado (Enter e Espaço)', async ({ page }) => {
    await page.goto('/');
    const html = page.locator('html');
    const botao = alternar(page);
    await botao.focus();
    await page.keyboard.press('Enter');
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await expect(botao).toBeFocused();
    await page.keyboard.press('Space');
    await expect(html).toHaveAttribute('data-theme', 'light');
  });

  test('"Sistema" continua no perfil, com setas no seletor', async ({ page, context }) => {
    await context.addCookies([
      { name: 'rs_demo_user', value: 'admin.teste', url: 'http://localhost:3000' },
      { name: 'rs_tema', value: 'dark', url: 'http://localhost:3000' },
    ]);
    await page.goto('/perfil');
    const escuro = page.getByRole('radio', { name: 'Escuro' });
    await expect(escuro).toHaveAttribute('aria-checked', 'true');

    await escuro.focus();
    await page.keyboard.press('Home');
    const sistema = page.getByRole('radio', { name: 'Sistema' });
    await expect(sistema).toBeFocused();
    await expect(sistema).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light'); // aparelho claro
    await expect.poll(() => cookieTema(context)).toBe('system');
  });
});

test.describe('acesso rápido e sistemas externos', () => {
  // A intranet inteira exige login: estes testes navegam como um funcionário.
  test.beforeEach(async ({ context, baseURL }) => {
    await comoConta(context, baseURL, 'funcionario');
  });

  test('celular: 9 atalhos ativos com os endereços certos, nos dois temas', async ({
    page,
  }, info) => {
    test.skip(info.project.name !== 'mobile', 'a grade de atalhos é do celular e do tablet');
    await page.goto('/');
    const grade = page.getByRole('region', { name: 'Acesso rápido' });
    await expect(grade.getByRole('listitem')).toHaveCount(9);
    await expect(grade.locator('[aria-disabled="true"]')).toHaveCount(0);

    for (const tema of ['light', 'dark'] as const) {
      if (tema === 'dark') await alternar(page).click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', tema);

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

  test('desktop: a barra lateral leva às consultas e aos 6 sistemas de qualquer página', async ({
    page,
  }, info) => {
    test.skip(info.project.name !== 'desktop', 'a barra lateral é do desktop');
    for (const rota of ['/', '/ramais', '/convenios']) {
      await page.goto(rota);
      const nav = page.getByRole('navigation', { name: 'Principal' });
      for (const [chave, url] of Object.entries(ATALHOS_EXTERNOS)) {
        const link = nav.locator(`a[data-atalho="${chave}"]`);
        await expect(link).toHaveAttribute('href', url);
        await expect(link).toHaveAttribute('target', '_blank');
        await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      }
      for (const href of Object.values(ATALHOS_INTERNOS)) {
        await expect(nav.locator(`a[href="${href}"]`).first()).toBeVisible();
      }
      await expect(nav.locator('a[aria-current="page"]')).toHaveAttribute('href', rota);
    }
    await expect(page.getByText(/chamados ti/i)).toHaveCount(0);
  });

  test('Ramais: filtra enquanto digita, mantém o termo na URL e Esc limpa', async ({ page }) => {
    await page.goto('/ramais');
    const campo = page.getByRole('searchbox', { name: /Buscar ramal/ });
    const contagem = page.locator('#ramais-contagem');
    await expect(contagem).toHaveText(/^\d+ ramais$/);
    await campo.fill('faturamento');
    await expect(contagem).toHaveText(/^\d+ de \d+ ramais$/);
    await expect(page.getByRole('button', { name: /^Ramal 114\./ })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Ramal 103\./ })).toHaveCount(0);
    await expect.poll(() => new URL(page.url()).searchParams.get('q')).toBe('faturamento');
    await campo.press('Escape');
    await expect(campo).toHaveValue('');
    await expect(page.getByRole('button', { name: /^Ramal 103\./ })).toBeVisible();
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
