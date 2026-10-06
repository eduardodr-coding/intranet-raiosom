import { expect, test } from '@playwright/test';
import { comoConta, CONTAS, type Conta, entrarPeloFormulario } from './ajuda';

test.describe('login com as contas de teste', () => {
  for (const conta of Object.keys(CONTAS) as Conta[]) {
    test(`${CONTAS[conta].username} entra e vê o próprio nome`, async ({ page }) => {
      await entrarPeloFormulario(page, conta, '/perfil');
      await expect(
        page.locator('main').getByText(CONTAS[conta].nome, { exact: true }),
      ).toBeVisible();
    });
  }

  test('usuário inexistente recebe erro sem revelar o motivo', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Usuário').fill('ninguem.existe');
    await page.getByLabel('Senha').fill('qualquer-senha-123');
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'inválidos' })).toHaveText(
      'Usuário ou senha inválidos.',
    );
  });

  test('o login devolve para a página pedida', async ({ page }) => {
    await page.goto('/admin/convenios');
    await expect(page).toHaveURL(/\/login\?next=%2Fadmin%2Fconvenios/);
    await page.getByLabel('Usuário').fill('superior.teste');
    await page.getByLabel('Senha').fill('qualquer-senha-123');
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/convenios$/);
  });
});

test.describe('Funcionário não vê nem acessa a administração', () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await comoConta(context, baseURL, 'funcionario');
  });

  test('nenhum ponto de entrada aparece', async ({ page }, info) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Administração' })).toHaveCount(0);
    await page.goto('/perfil');
    await expect(page.getByRole('link', { name: 'Administração' })).toHaveCount(0);
    await page.goto('/convenios');
    await expect(page.getByRole('link', { name: 'Cadastrar convênio' })).toHaveCount(0);
    await page.goto('/corpo-clinico');
    await expect(page.getByRole('link', { name: 'Cadastrar médico' })).toHaveCount(0);
    if (info.project.name === 'desktop') {
      await page
        .getByRole('button', { name: /Conta de|Colaborador Teste/ })
        .first()
        .click();
      await expect(page.getByRole('link', { name: 'Administração' })).toHaveCount(0);
    }
  });

  for (const rota of [
    '/admin',
    '/admin/convenios',
    '/admin/ramais',
    '/admin/usuarios',
    '/admin/auditoria',
  ]) {
    test(`${rota} manda para /sem-permissao`, async ({ page }) => {
      await page.goto(rota);
      await expect(page).toHaveURL(/\/sem-permissao$/);
      await expect(
        page.getByRole('heading', { name: 'Seu perfil não tem acesso a esta área' }),
      ).toBeVisible();
    });
  }
});

test.describe('Supervisor vê o diretório, mas não usuários nem auditoria', () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await comoConta(context, baseURL, 'superior');
  });

  test('visão geral lista só as seções permitidas', async ({ page }) => {
    await page.goto('/admin');
    const main = page.locator('main');
    for (const secao of ['Convênios', 'Corpo Clínico', 'Ramais', 'Sobreaviso', 'Banners']) {
      await expect(main.getByRole('link', { name: new RegExp(`^${secao}`) }).first()).toBeVisible();
    }
    await expect(main.getByRole('link', { name: /^Usuários/ })).toHaveCount(0);
    await expect(main.getByRole('link', { name: /^Auditoria/ })).toHaveCount(0);
  });

  for (const rota of ['/admin/usuarios', '/admin/auditoria']) {
    test(`${rota} manda para /sem-permissao`, async ({ page }) => {
      await page.goto(rota);
      await expect(page).toHaveURL(/\/sem-permissao$/);
    });
  }
});

test('Admin vê usuários e a auditoria com linhas de exemplo', async ({
  page,
  context,
  baseURL,
}) => {
  await comoConta(context, baseURL, 'admin');
  await page.goto('/admin/usuarios');
  await expect(page.getByRole('button', { name: 'Novo usuário' })).toBeVisible();
  await page.goto('/admin/auditoria');
  await expect(page.getByText('Exemplo', { exact: true }).first()).toBeVisible();
  await page.getByLabel('Ação', { exact: true }).selectOption('FALHA_LOGIN');
  await page.getByRole('button', { name: 'Filtrar' }).click();
  await expect(page).toHaveURL(/acao=FALHA_LOGIN/);
  await expect(page.locator('tbody tr')).toHaveCount(1);
});

test('com INTRANET_CHAT=1, o Chat aparece para quem entrou', async ({
  page,
  context,
  baseURL,
}, info) => {
  test.skip(info.project.name !== 'desktop', 'a barra lateral é do desktop');
  await comoConta(context, baseURL, 'funcionario');
  await page.goto('/');
  await expect(
    page.getByRole('navigation', { name: 'Principal' }).locator('a[href="/chat"]'),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: /^Mensagens/ })).toBeVisible();
});
