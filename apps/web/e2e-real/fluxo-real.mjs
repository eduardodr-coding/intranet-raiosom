// Teste de ponta a ponta com o BANCO DE VERDADE, no schema isolado "teste" (porta 3200).
// Não faz parte da suíte padrão (essa roda em modo demonstração, sem banco).
//   node apps/web/e2e-real/fluxo-real.mjs
import { chromium } from '@playwright/test';

const BASE = 'http://localhost:3200';
const SENHA = 'Teste-123456!';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL ?? 'msedge' });
const resultados = [];
const ok = (nome, condicao, detalhe = '') => {
  resultados.push({ nome, ok: !!condicao });
  console.log(`${condicao ? 'OK   ' : 'FALHA'} ${nome}${detalhe ? ` — ${detalhe}` : ''}`);
};

async function novaPagina(tamanho = { width: 1440, height: 900 }) {
  const ctx = await browser.newContext({ viewport: tamanho });
  const page = await ctx.newPage();
  page.erros = [];
  page.on('pageerror', (e) => page.erros.push(e.message.slice(0, 160)));
  return { ctx, page };
}
async function entrar(page, usuario, senha = SENHA) {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle' });
  // O botão de tema só ganha o nome "Ativar modo..." depois que a página hidrata.
  await page.getByRole('button', { name: /Ativar modo/ }).waitFor();
  await page.getByLabel('Usuário').fill(usuario);
  await page.getByLabel('Senha').fill(senha);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  // Sai da tela de login (sucesso) ou mostra o erro (falha): o que vier primeiro.
  await Promise.race([
    page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 6000 }),
    page.locator('form p[role="alert"]').first().waitFor({ timeout: 6000 }),
  ]).catch(() => {});
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(500);
}
const url = (page) => page.url().replace(BASE, '');

// ---------------------------------------------------------------- acesso e login
{
  const { ctx, page } = await novaPagina();
  await page.goto(BASE + '/ramais', { waitUntil: 'networkidle' });
  ok('sem login, /ramais manda para o login', url(page).startsWith('/login'), url(page));
  await entrar(page, 'admin.teste', 'senha-errada-123');
  ok(
    'senha errada é recusada sem revelar o motivo',
    (await page.locator('form p[role="alert"]').first().textContent())?.includes(
      'Usuário ou senha inválidos',
    ),
  );
  await entrar(page, 'admin.teste');
  ok('admin entra e vai para a home', url(page) === '/' || url(page) === '', url(page));
  ok(
    'home em modo real mostra o aviso de mural em breve',
    await page.getByText('O mural chega em breve').isVisible(),
  );
  ok('sem faixa de demonstração', (await page.getByText('Dados de demonstração').count()) === 0);
  await page.goto(BASE + '/ramais', { waitUntil: 'networkidle' });
  ok('/ramais abre logado', url(page) === '/ramais');
  await ctx.close();
}

// ---------------------------------------------------------------- bloqueio por tentativas
{
  const { ctx, page } = await novaPagina();
  for (let i = 0; i < 5; i++) await entrar(page, 'bloqueio.teste', 'errada-' + i);
  await entrar(page, 'bloqueio.teste', 'errada-final');
  const msg = (await page.locator('form p[role="alert"]').first().textContent()) ?? '';
  ok('depois de 5 erros o login é bloqueado', /Muitas tentativas/.test(msg), msg.slice(0, 60));
  await ctx.close();
}

// ---------------------------------------------------------------- senha temporária obrigatória
{
  const { ctx, page } = await novaPagina();
  await entrar(page, 'novo.temp', 'Temporaria-1234');
  ok('senha temporária leva a /trocar-senha', url(page).startsWith('/trocar-senha'), url(page));
  await page.goto(BASE + '/ramais', { waitUntil: 'networkidle' });
  ok(
    'não dá para pular a troca digitando outra URL',
    url(page).startsWith('/trocar-senha'),
    url(page),
  );
  await page.getByLabel('Senha temporária').fill('Temporaria-1234');
  await page.getByLabel('Nova senha', { exact: true }).fill('Senha-Nova-9876');
  await page.getByLabel('Confirme a nova senha').fill('Senha-Nova-9876');
  await page
    .getByRole('button', { name: /Trocar senha|Salvar/ })
    .first()
    .click();
  await page
    .waitForURL((u) => !u.pathname.startsWith('/trocar-senha'), { timeout: 10000 })
    .catch(() => {});
  ok('troca a senha e entra na intranet', url(page) === '/' || url(page) === '', url(page));
  await page.goto(BASE + '/ramais', { waitUntil: 'networkidle' });
  ok('depois da troca, /ramais abre', url(page) === '/ramais');
  await ctx.close();
  const { ctx: c2, page: p2 } = await novaPagina();
  await entrar(p2, 'novo.temp', 'Senha-Nova-9876');
  ok('login com a senha nova funciona', !url(p2).startsWith('/login'), url(p2));
  await c2.close();
}

// ---------------------------------------------------------------- permissões no servidor
{
  const { ctx, page } = await novaPagina();
  await entrar(page, 'funcionario.teste');
  await page.goto(BASE + '/admin/convenios', { waitUntil: 'networkidle' });
  await page.waitForURL(/sem-permissao/, { timeout: 8000 }).catch(() => {});
  ok('funcionário é barrado no painel', url(page).startsWith('/sem-permissao'), url(page));
  await ctx.close();
}
{
  const { ctx, page } = await novaPagina();
  await entrar(page, 'superior.teste');
  await page.goto(BASE + '/admin/servicos', { waitUntil: 'networkidle' });
  await page.waitForURL(/sem-permissao/, { timeout: 8000 }).catch(() => {});
  ok(
    'supervisor não edita os endereços dos sistemas',
    url(page).startsWith('/sem-permissao'),
    url(page),
  );
  await page.goto(BASE + '/admin/usuarios', { waitUntil: 'networkidle' });
  await page.waitForURL(/sem-permissao/, { timeout: 8000 }).catch(() => {});
  ok('supervisor não vê usuários', url(page).startsWith('/sem-permissao'), url(page));
  await page.goto(BASE + '/admin/convenios', { waitUntil: 'networkidle' });
  ok('supervisor abre convênios', url(page) === '/admin/convenios');
  await ctx.close();
}

// ---------------------------------------------------------------- CRUD de verdade (convênio, ramal, médico)
{
  const { ctx, page } = await novaPagina();
  await entrar(page, 'superior.teste');

  // Convênio
  await page.goto(BASE + '/admin/convenios?novo=1', { waitUntil: 'networkidle' });
  let form = page.getByRole('dialog', { name: 'Cadastrar convênio' });
  await form.getByLabel('Nome').fill('Convênio Real de Teste');
  await form.getByLabel('Exames cobertos').fill('Raio-X, ultrassom');
  await form.getByLabel('Regra de autorização').fill('Sem autorização prévia');
  await form.getByRole('button', { name: 'Salvar' }).click();
  await page.waitForTimeout(2500);
  await page.goto(BASE + '/convenios', { waitUntil: 'networkidle' });
  ok(
    'convênio gravado aparece na página pública',
    await page.getByText('Convênio Real de Teste').first().isVisible(),
  );
  await page.goto(BASE + '/admin/convenios?novo=1', { waitUntil: 'networkidle' });
  form = page.getByRole('dialog', { name: 'Cadastrar convênio' });
  await form.getByLabel('Nome').fill('Convênio Real de Teste');
  await form.getByLabel('Exames cobertos').fill('x');
  await form.getByLabel('Regra de autorização').fill('y');
  await form.getByRole('button', { name: 'Salvar' }).click();
  await page.waitForTimeout(2000);
  ok(
    'convênio com nome repetido é recusado',
    await page.getByText('Já existe um convênio com esse nome').isVisible(),
  );

  // Ramal
  await page.goto(BASE + '/admin/ramais?novo=1', { waitUntil: 'networkidle' });
  form = page.getByRole('dialog', { name: 'Cadastrar ramal' });
  await form.getByLabel('Número').fill('0+4777');
  await form.getByLabel('Descrição').fill('Guichê de Teste Real');
  await form.getByRole('button', { name: 'Salvar' }).click();
  await page.waitForTimeout(2500);
  await page.goto(BASE + '/ramais?q=4777', { waitUntil: 'networkidle' });
  ok(
    'ramal gravado é achado pela busca "4777"',
    await page.getByText('Guichê de Teste Real').first().isVisible(),
  );

  // Médico com foto
  await page.goto(BASE + '/admin/corpo-clinico?novo=1', { waitUntil: 'networkidle' });
  form = page.getByRole('dialog', { name: 'Cadastrar médico' });
  await form.getByLabel('Nome').fill('Dra. Real de Teste');
  await form.getByLabel('CRM').fill('CRM/RS 99999');
  await form.getByLabel('Especialidade').fill('Radiologia');
  await form.getByText('Gravataí').click();
  await form.getByText('Seg', { exact: true }).click();
  await form.getByRole('button', { name: 'Salvar' }).click();
  await page.waitForTimeout(2500);
  await page.goto(BASE + '/corpo-clinico', { waitUntil: 'networkidle' });
  ok(
    'médico gravado aparece em Corpo Clínico',
    await page.getByText('Dra. Real de Teste').first().isVisible(),
  );

  ok(
    'sem erros de JavaScript nas telas do painel',
    page.erros.length === 0,
    page.erros.join(' | '),
  );
  await ctx.close();
}

// ---------------------------------------------------------------- admin: usuários, serviços, auditoria
{
  const { ctx, page } = await novaPagina();
  await entrar(page, 'admin.teste');
  await page.goto(BASE + '/admin/servicos', { waitUntil: 'networkidle' });
  ok('admin abre Serviços', url(page) === '/admin/servicos');

  await page.goto(BASE + '/admin/usuarios', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /Novo usuário/ }).click();
  const form = page.getByRole('dialog', { name: /Novo usuário|Cadastrar usuário/ });
  await form.getByLabel('Nome completo').fill('Fulano Criado No Teste');
  await form.getByLabel('Usuário').fill('fulano.criado');
  await form.getByRole('button', { name: 'Salvar' }).click();
  await page.waitForTimeout(3000);
  const senhaMostrada = await page
    .getByRole('dialog', { name: 'Senha temporária gerada' })
    .locator('p.font-mono')
    .textContent()
    .catch(() => null);
  ok(
    'usuário criado: o servidor gera e mostra a senha temporária uma vez',
    !!senhaMostrada && /^Rs-/.test(senhaMostrada.trim()),
    senhaMostrada ? 'Rs-****' : 'sem senha',
  );
  await page.getByRole('button', { name: 'Pronto' }).click();

  await page.goto(BASE + '/admin/auditoria', { waitUntil: 'networkidle' });
  const corpo = (await page.locator('main').textContent()) ?? '';
  ok(
    'auditoria registra login, criação de convênio e de usuário',
    /Entrou/.test(corpo) && /Criou/.test(corpo),
    '',
  );
  ok('auditoria nunca mostra senha ou hash', !/\$argon2|Rs-[a-z0-9]{4}-/.test(corpo));
  await ctx.close();
}

// ---------------------------------------------------------------- sair e sessão encerrada
{
  const { ctx, page } = await novaPagina();
  await entrar(page, 'funcionario.teste');
  await page.goto(BASE + '/perfil', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Sair' }).click();
  await page.waitForURL(/login/, { timeout: 8000 }).catch(() => {});
  ok('sair leva ao login', url(page).startsWith('/login'));
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.waitForURL(/login/, { timeout: 8000 }).catch(() => {});
  ok('depois de sair, a intranet fecha', url(page).startsWith('/login'));
  await ctx.close();
}

await browser.close();
const falhas = resultados.filter((r) => !r.ok);
console.log(`\n${resultados.length - falhas.length}/${resultados.length} verificações passaram`);
process.exit(falhas.length ? 1 : 0);
