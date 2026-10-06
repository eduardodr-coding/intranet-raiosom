import { expect, type Page, test } from '@playwright/test';
import { comoConta, diaDaquiA } from './ajuda';

test.beforeEach(async ({ context, baseURL }) => {
  await comoConta(context, baseURL, 'superior');
});

const painel = (page: Page, titulo: string) => page.getByRole('dialog', { name: titulo });
const aviso = (page: Page) => page.getByRole('status').filter({ hasText: 'validado' });

test.describe('Supervisor cadastra', () => {
  test('médico: erros sem os campos obrigatórios e validado quando completo', async ({ page }) => {
    await page.goto('/corpo-clinico');
    await page.getByRole('link', { name: 'Cadastrar médico' }).first().click();
    const form = painel(page, 'Cadastrar médico');
    await expect(form).toBeVisible();

    await form.getByRole('button', { name: 'Salvar' }).click();
    await expect(form.getByText('Informe o nome do médico')).toBeVisible();
    await expect(form.getByText('Escolha ao menos uma unidade')).toBeVisible();
    await expect(form.getByText('Escolha ao menos um dia')).toBeVisible();

    await form.getByLabel('Nome').fill('Dra. Exemplo de Teste');
    await form.getByLabel('CRM').fill('CRM/RS 12345');
    await form.getByLabel('Especialidade').fill('Radiologia');
    await form.getByText('Gravataí').click();
    await form.getByText('Seg', { exact: true }).click();
    await form.getByRole('button', { name: 'Salvar' }).click();
    await expect(form).toBeHidden();
    await expect(aviso(page)).toContainText('"Dra. Exemplo de Teste" validado');
  });

  test('convênio: erros sem os campos obrigatórios e validado quando completo', async ({
    page,
  }) => {
    await page.goto('/convenios');
    await page.getByRole('link', { name: 'Cadastrar convênio' }).click();
    const form = painel(page, 'Cadastrar convênio');

    await form.getByRole('button', { name: 'Salvar' }).click();
    await expect(form.getByText('Informe o nome do convênio')).toBeVisible();
    await expect(form.getByText('Informe os exames cobertos')).toBeVisible();

    await form.getByLabel('Nome').fill('Convênio de Teste');
    await form.getByLabel('Exames cobertos').fill('Raio-X, ultrassom');
    await form.getByLabel('Regra de autorização').fill('Sem autorização prévia');
    await form.getByRole('button', { name: 'Salvar' }).click();
    await expect(form).toBeHidden();
    await expect(aviso(page)).toContainText('"Convênio de Teste" validado');
  });

  test('ramal: aceita 0+4001 e recusa número já usado na unidade', async ({ page }) => {
    await page.goto('/admin/ramais?novo=1');
    const form = painel(page, 'Cadastrar ramal');
    await form.getByLabel('Número').fill('0+4001');
    await form.getByLabel('Descrição').fill('Guichê novo');
    await form.getByRole('button', { name: 'Salvar' }).click();
    await expect(form.getByText(/O ramal 0\+4001 já é de/)).toBeVisible();

    await form.getByLabel('Número').fill('0+4099');
    await form.getByRole('button', { name: 'Salvar' }).click();
    await expect(aviso(page)).toContainText('Ramal 0+4099 validado');
  });
});

test('busca de ramal: "4001" acha "0+4001"', async ({ page }) => {
  await page.goto('/ramais');
  await page.getByRole('searchbox', { name: /Buscar ramal/ }).fill('4001');
  await expect(page.getByRole('button', { name: /^Ramal 0\+4001\./ })).toBeVisible();
  await expect(page.locator('#ramais-contagem')).toHaveText(/^1 de \d+ ramais$/);
});

test.describe('mural: expiração', () => {
  const publicar = (page: Page) =>
    page.locator('#form-publicacao').getByRole('button', { name: 'Publicar', exact: true });

  test.skip(
    ({ viewport }) => (viewport?.width ?? 0) < 1024,
    'o botão Publicar do formulário é do desktop',
  );

  test('6 meses é aceito e 1 mês é o padrão', async ({ page }) => {
    await page.goto('/publicacoes/nova');
    await expect(page.getByRole('radio', { name: '1 mês' })).toBeChecked();
    await page.getByLabel('Texto da publicação').fill('Comunicado de teste');
    await page.getByText('6 meses', { exact: true }).click();
    await publicar(page).click();
    await expect(page.getByRole('status').filter({ hasText: 'Publicação validada' })).toBeVisible();
  });

  test('6 meses em data personalizada é aceito; 7 meses é recusado', async ({ page }) => {
    await page.goto('/publicacoes/nova');
    await page.getByLabel('Texto da publicação').fill('Comunicado de teste');
    await page.getByText('Outra data', { exact: true }).click();
    const data = page.getByLabel('Data de expiração');

    await data.fill(diaDaquiA(6));
    await expect(page.getByRole('alert').filter({ hasText: 'no máximo' })).toHaveCount(0);
    await publicar(page).click();
    await expect(page.getByRole('status').filter({ hasText: 'Publicação validada' })).toBeVisible();

    await data.fill(diaDaquiA(7));
    const erro = page.getByRole('alert').filter({ hasText: 'no máximo 6 meses' });
    await expect(erro).toHaveText('A publicação pode ficar visível por no máximo 6 meses');
    await publicar(page).click();
    // O servidor repete a regra com a mesma mensagem.
    await expect(erro).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: 'Publicação validada' })).toHaveCount(
      0,
    );
  });
});
