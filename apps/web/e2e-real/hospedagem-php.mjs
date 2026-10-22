// Site em páginas prontas + API em PHP (hospedagem sem Node), no navegador, contra um banco de
// TESTE. Antes: `pnpm --filter @intranet/web empacotar` e o servidor do PHP (php/servidor-dev.php)
// na porta 8080 apontando para o banco de teste.
//   ADMIN_SENHA=... node apps/web/e2e-real/hospedagem-php.mjs
import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { png, xlsx } from './arquivos-teste.mjs';

const ORIGEM = process.env.ORIGEM ?? 'http://localhost:8080';
const BASE = ORIGEM + '/intranet';
const ADMIN = process.env.ADMIN_USUARIO ?? 'admin.local';
const ADMIN_SENHA = process.env.ADMIN_SENHA ?? 'Nova-Senha-Forte-1';
const sufixo = Date.now().toString(36).slice(-5);

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL ?? 'msedge' });
const resultados = [];
const ok = (nome, cond, detalhe = '') => {
  resultados.push(!!cond);
  console.log(`${cond ? 'OK   ' : 'FALHA'} ${nome}${detalhe ? ' — ' + detalhe : ''}`);
};
const url = (p) => p.url().replace(BASE, '');
const larguraNatural = (img) => img.evaluate((i) => i.naturalWidth).catch(() => 0);

async function sessao(usuario, senha) {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
  });
  const page = await ctx.newPage();
  page.erros = [];
  page.on('pageerror', (e) => page.erros.push(e.message.slice(0, 160)));
  // Violação de CSP e erro de script aparecem no console.
  page.on('console', (m) => {
    if (m.type() === 'error' && !/401|409|Failed to load resource/.test(m.text())) {
      page.erros.push(m.text().slice(0, 200));
    }
  });
  await page.goto(BASE + '/login/', { waitUntil: 'networkidle' });
  await page.getByLabel('Usuário').fill(usuario);
  await page.getByLabel('Senha').fill(senha);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await Promise.race([
    page.waitForURL((u) => !u.pathname.includes('/login'), { timeout: 10000 }),
    page.locator('form p[role="alert"]').first().waitFor({ timeout: 10000 }),
  ]).catch(() => {});
  await page.waitForLoadState('networkidle');
  return { ctx, page };
}

async function ir(page, caminho) {
  await page.goto(BASE + caminho, { waitUntil: 'networkidle' });
}

// ------------------------------------------------------------- proteção básica da API
{
  const semCabecalho = await fetch(BASE + '/api/?r=login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: ADMIN, password: ADMIN_SENHA }),
  });
  ok('POST sem o cabeçalho X-Intranet é recusado (CSRF)', semCabecalho.status === 403);
  const outraOrigem = await fetch(BASE + '/api/?r=login', {
    method: 'POST',
    headers: {
      'X-Intranet': '1',
      Origin: 'https://site-malicioso.com',
      'Content-Type': 'application/json',
    },
    body: '{}',
  });
  ok('POST vindo de outro site é recusado', outraOrigem.status === 403);
  const lib = await fetch(BASE + '/api/_lib/compartilhado.json');
  ok('pasta _lib do PHP não abre pelo navegador', lib.status === 403, String(lib.status));
  const dados = await fetch(BASE + '/api/?r=ramais', { headers: { 'X-Intranet': '1' } });
  ok('dados exigem login', dados.status === 401);
}

// ------------------------------------------------------------- login e páginas
const { ctx, page } = await sessao(ADMIN, ADMIN_SENHA);
ok('admin entra e chega ao início', url(page) === '/' || url(page) === '', url(page));
ok('início mostra a saudação', (await page.getByText(/Bom dia|Boa tarde|Boa noite/).count()) > 0);
const cookies = await ctx.cookies();
const sess = cookies.find((c) => c.name === 'rs_sessao');
ok(
  'cookie de sessão é httpOnly e só vale em /intranet',
  !!sess && sess.httpOnly && sess.path === '/intranet',
  JSON.stringify(sess && { path: sess.path, httpOnly: sess.httpOnly }),
);

await ir(page, '/ramais/');
ok(
  'Ramais lista os ramais do banco',
  (await page
    .locator('main')
    .getByText(/ramais/)
    .count()) > 0 && (await page.locator('main li').count()) > 10,
);
await page.getByRole('link', { name: 'Cachoeirinha' }).first().click();
await page.waitForURL(/unidade=CACHOEIRINHA/);
await page.waitForLoadState('networkidle');
ok('filtro de unidade troca a lista sem recarregar', /unidade=CACHOEIRINHA/.test(page.url()));

await ir(page, '/servicos/');
ok('Serviços mostra os sistemas', (await page.getByText('Webmail').count()) > 0);

await ir(page, '/busca/?q=recep');
ok('Busca encontra ramais', (await page.getByText(/resultados? encontrados?/).count()) > 0);

await page.locator('#busca-global').fill('webmail');
await page.keyboard.press('Enter');
await page.waitForURL(/q=webmail/);
await page.waitForLoadState('networkidle');
ok(
  'formulário de busca navega dentro de /intranet',
  page.url().startsWith(BASE + '/busca'),
  page.url(),
);

// ------------------------------------------------------------- foto de perfil
await ir(page, '/perfil/');
await page
  .locator('input[type=file]')
  .setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: png(600, 400, [200, 40, 40]) });
await page.getByRole('button', { name: 'Usar esta foto' }).click();
await page.waitForSelector('main img[src*="tipo=avatar"]', { timeout: 15000 }).catch(() => {});
const av = page.locator('main img[src*="tipo=avatar"]').first();
const srcAvatar = (await av.count()) ? await av.getAttribute('src') : null;
const respAvatar = srcAvatar ? await ctx.request.get(ORIGEM + srcAvatar) : null;
ok(
  'foto de perfil sobe e é servida como webp',
  respAvatar?.status() === 200 && respAvatar.headers()['content-type'] === 'image/webp',
  `${respAvatar?.status()} ${respAvatar?.headers()['content-type']}`,
);
const anonimo = srcAvatar ? await fetch(ORIGEM + srcAvatar) : null;
ok('a foto não abre sem login', anonimo?.status === 401, String(anonimo?.status));

// ------------------------------------------------------------- cadastros do painel
const CONV = `Convênio PHP ${sufixo}`;
await ir(page, '/admin/convenios/?novo=1');
let form = page.getByRole('dialog', { name: 'Cadastrar convênio' });
await form.getByLabel('Nome').fill(CONV);
await form.getByLabel(/Link de autorização/).fill('javascript:alert(1)');
await form.getByRole('button', { name: 'Salvar' }).click();
ok('link que não é http(s) é recusado', (await form.getByText(/começando com http/).count()) > 0);
await form.getByLabel(/Link de autorização/).fill('https://autoriza.example.com/guia?x=1');
await form
  .locator('input[type=file]')
  .setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: png(800, 300, [20, 60, 160]) });
await page.waitForTimeout(1000);
await form.getByRole('button', { name: 'Salvar' }).click();
await page
  .getByText(`Convênio "${CONV}" salvo.`)
  .waitFor({ timeout: 10000 })
  .catch(() => {});
ok(
  'convênio com logo é salvo (aviso verde)',
  (await page.getByText(`Convênio "${CONV}" salvo.`).count()) > 0,
);
await page
  .locator('li', { hasText: CONV })
  .first()
  .waitFor({ timeout: 8000 })
  .catch(() => {});
ok(
  'a lista do painel atualiza sozinha depois de salvar',
  (await page.locator('li', { hasText: CONV }).count()) > 0,
);
await ir(page, '/convenios/');
const logo = page.locator('img[src*="tipo=convenio"]').first();
ok(
  'logo aparece em Convênios e carrega',
  (await logo.count()) > 0 && (await larguraNatural(logo)) > 0,
);
const autorizar = page
  .locator('li', { hasText: CONV })
  .getByRole('link', { name: /Autorize aqui/ });
ok(
  'o bloco do convênio tem o botão "Autorize aqui" com o link cadastrado, em outra aba',
  (await autorizar.getAttribute('href')) === 'https://autoriza.example.com/guia?x=1' &&
    (await autorizar.getAttribute('target')) === '_blank' &&
    /noopener/.test((await autorizar.getAttribute('rel')) ?? ''),
);

// erro de validação vindo do formulário
await ir(page, '/admin/convenios/?novo=1');
form = page.getByRole('dialog', { name: 'Cadastrar convênio' });
await form.getByLabel('Nome').fill(CONV);
await form.getByRole('button', { name: 'Salvar' }).click();
await page
  .getByText('Já existe um convênio com esse nome.')
  .waitFor({ timeout: 8000 })
  .catch(() => {});
ok(
  'nome repetido volta como erro no campo (regra do servidor)',
  (await page.getByText('Já existe um convênio com esse nome.').count()) > 0,
);

// ramal
const NUM = String(9000 + Math.floor(Math.random() * 999));
await ir(page, '/admin/ramais/?novo=1');
form = page.getByRole('dialog', { name: /Cadastrar ramal|Novo ramal/ });
await form.getByLabel('Descrição').fill(`Ramal PHP ${sufixo}`);
await form.getByLabel(/Número/).fill(NUM);
await form
  .getByLabel('Unidade')
  .selectOption('GRAVATAI')
  .catch(() => form.getByText('Gravataí').first().click());
await form.getByRole('button', { name: 'Salvar' }).click();
await page
  .getByText(`Ramal ${NUM} salvo.`)
  .waitFor({ timeout: 10000 })
  .catch(() => {});
ok('ramal salvo', (await page.getByText(`Ramal ${NUM} salvo.`).count()) > 0);

// médico
await ir(page, '/admin/corpo-clinico/?novo=1');
form = page.getByRole('dialog', { name: 'Cadastrar profissional' });
await form.getByLabel('Nome').fill(`Dra. PHP ${sufixo}`);
await form.getByLabel('Número do conselho').fill('22222');
await form.getByLabel('Especialidade').fill('Radiologia');
await form.getByText('Gravataí').click();
await form.getByRole('button', { name: 'Salvar' }).click();
await page
  .getByText(`Médico "Dra. PHP ${sufixo}" salvo.`)
  .waitFor({ timeout: 10000 })
  .catch(() => {});
await ir(page, '/corpo-clinico/');
ok('médico aparece em Corpo Clínico', (await page.getByText(`Dra. PHP ${sufixo}`).count()) > 0);

// CIPA e Brigadistas
for (const [rota, rotulo, nome] of [
  ['cipa', 'CIPA', `Cipeira ${sufixo}`],
  ['brigadistas', 'Brigadistas', `Brigadista ${sufixo}`],
]) {
  await ir(page, `/admin/${rota}/?novo=1`);
  const fe = page.getByRole('dialog', { name: 'Cadastrar pessoa' });
  await fe.getByLabel('Nome', { exact: true }).fill(nome);
  await fe.getByLabel('Função na equipe').fill('Titular');
  await fe
    .locator('input[type=file]')
    .setInputFiles({
      name: 'foto.png',
      mimeType: 'image/png',
      buffer: png(500, 500, [90, 40, 130]),
    });
  await page.getByRole('button', { name: 'Usar esta foto' }).click();
  await page.waitForTimeout(800);
  await fe.getByRole('button', { name: 'Salvar' }).click();
  await page
    .getByText(`"${nome}" salvo`)
    .waitFor({ timeout: 10000 })
    .catch(() => {});
  await ir(page, `/${rota}/`);
  const cartao = page.locator('li', { hasText: nome });
  ok(
    `${rotulo}: a pessoa aparece na página com função`,
    (await cartao.getByText('Titular').count()) > 0,
  );
  const fotoEq = cartao.locator('img[src*="tipo=equipe"]').first();
  ok(`${rotulo}: a foto carrega`, (await fotoEq.count()) > 0 && (await larguraNatural(fotoEq)) > 0);
}
const rEq = await ctx.request.post(ORIGEM + '/intranet/api/?r=equipe-salvar', {
  headers: { 'X-Intranet': '1' },
  multipart: { equipe: 'OUTRA', nome: 'Fulano de Tal', funcao: 'X1' },
});
ok('equipe inválida é recusada', !!(await rEq.json()).erro);

// serviço
await ir(page, '/admin/servicos/');
ok('painel de serviços abre para o admin', (await page.getByText('Webmail').count()) > 0);

// auditoria
await ir(page, '/admin/auditoria/');
ok('auditoria registra as ações feitas pelo PHP', (await page.getByText(CONV).count()) > 0);

// ------------------------------------------------------------- usuários e senha obrigatória
const USUARIO = `php.${sufixo}`;
await ir(page, '/admin/usuarios/');
await page.getByRole('button', { name: /Novo usuário/ }).click();
const fu = page.getByRole('dialog', { name: /Novo usuário|Cadastrar usuário/ });
await fu.getByLabel('Nome completo').fill(`Pessoa PHP ${sufixo}`);
await fu.getByLabel('Usuário').fill(USUARIO);
await fu.getByRole('button', { name: 'Salvar' }).click();
const dlg = page.getByRole('dialog', { name: 'Senha temporária gerada' });
await dlg.waitFor({ timeout: 10000 }).catch(() => {});
const senha1 = (
  (await dlg
    .locator('p.font-mono')
    .textContent()
    .catch(() => '')) ?? ''
).trim();
ok(
  'usuário novo recebe senha provisória de 6 números gerada pelo PHP',
  /^\d{6}$/.test(senha1),
  senha1,
);
await page
  .getByRole('button', { name: 'Pronto' })
  .click()
  .catch(() => {});

const nova = await sessao(USUARIO, senha1);
ok(
  'primeiro login cai na troca de senha obrigatória',
  url(nova.page).startsWith('/trocar-senha'),
  url(nova.page),
);
await ir(nova.page, '/ramais/');
await nova.page.waitForURL(/trocar-senha/, { timeout: 8000 }).catch(() => {});
ok(
  'antes de trocar, qualquer página volta para a troca',
  url(nova.page).startsWith('/trocar-senha'),
  url(nova.page),
);
await nova.page.getByLabel('Senha temporária').fill(senha1);
await nova.page.getByLabel('Nova senha', { exact: true }).fill('Minha-Senha-2026');
await nova.page.getByLabel('Confirme a nova senha').fill('Minha-Senha-2026');
await nova.page
  .getByRole('button', { name: /Trocar senha|Salvar/ })
  .first()
  .click();
await nova.page
  .waitForURL((u) => !u.pathname.includes('/trocar-senha'), { timeout: 10000 })
  .catch(() => {});
await nova.page.waitForLoadState('networkidle');
ok(
  'depois de trocar, entra na intranet',
  !url(nova.page).startsWith('/trocar-senha'),
  url(nova.page),
);
await ir(nova.page, '/admin/usuarios/');
await nova.page.waitForURL(/sem-permissao/, { timeout: 8000 }).catch(() => {});
ok(
  'funcionário não entra no painel de usuários',
  url(nova.page).startsWith('/sem-permissao'),
  url(nova.page),
);
const direto = await nova.ctx.request.get(BASE + '/api/?r=usuarios', {
  headers: { 'X-Intranet': '1' },
});
ok('...nem pela API direto (403)', direto.status() === 403, String(direto.status()));
ok(
  'sem erros de script na sessão do funcionário',
  nova.page.erros.length === 0,
  nova.page.erros.join(' | '),
);

// sair
await ir(nova.page, '/perfil/');
await nova.page.getByRole('button', { name: /^Sair/ }).click();
await nova.page.waitForURL(/\/login/, { timeout: 8000 }).catch(() => {});
ok('Sair volta para o login', url(nova.page).startsWith('/login'));
const depoisDeSair = await nova.ctx.request.get(BASE + '/api/?r=sessao', {
  headers: { 'X-Intranet': '1' },
});
ok('...e a sessão deixa de valer', depoisDeSair.status() === 401);
await nova.ctx.close();

// ------------------------------------------------------------- importação de planilha (.xlsx)
await ir(page, '/admin/usuarios/importar/');
await page.locator('#arquivo-planilha').setInputFiles({
  name: 'equipe.xlsx',
  mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  buffer: xlsx([
    ['NOME SETOR', 'NOME CARGO', 'NOME FUNCIONÁRIO', 'USUARIO', 'SENHA'],
    [
      'T.I',
      'AUXILIAR INFORMATICA',
      `TESTE${sufixo.toUpperCase()} DA SILVA`,
      `teste${sufixo}.silva`,
      '123456',
    ],
    ['COMPRAS', 'SUPERVISOR DE COMPRAS', '', '', ''],
  ]),
});
await page.getByRole('button', { name: 'Conferir planilha' }).click();
const criar = page.getByRole('button', { name: 'Criar 1 conta(s)' });
await criar.waitFor({ timeout: 10000 }).catch(() => {});
ok(
  'planilha no modelo do RH é conferida (1 conta, cargo vago ignorado)',
  (await criar.count()) > 0 && (await page.getByText(/ignoradas/).count()) > 0,
);
const [download] = await Promise.all([
  page.waitForEvent('download', { timeout: 10000 }).catch(() => null),
  criar.click(),
]);
const csv = download ? await readFile(await download.path(), 'utf8') : '';
ok(
  'cria a conta e baixa as senhas temporárias',
  csv.includes(`teste${sufixo}.silva;`) && !csv.includes('123456'),
);
await ir(page, '/admin/usuarios/');
ok(
  'conta importada aparece com nome legível e perfil Admin (setor TI)',
  (await page
    .getByRole('row', { name: new RegExp(`Teste${sufixo}`, 'i') })
    .getByText('Administrador')
    .count()) > 0,
);

// ------------------------------------------------------------- mais cadastros (datas e imagens)
const salvo = async (texto) => {
  await page
    .getByText(texto)
    .first()
    .waitFor({ timeout: 10000 })
    .catch(() => {});
  return (await page.getByText(texto).count()) > 0;
};
const amanha = new Date(Date.now() + 86_400_000);
const dt = (d, h) => `${d.toISOString().slice(0, 10)}T${h}`;

await ir(page, '/admin/celulares/?novo=1');
form = page.getByRole('dialog', { name: 'Cadastrar celular' });
await form.getByLabel('Descrição').fill(`Celular PHP ${sufixo}`);
await form.getByLabel('Número').fill('(51) 99999-0000');
await form.getByLabel('Mostrar no card da home').check();
await form.getByRole('button', { name: 'Salvar' }).click();
ok('celular salvo', await salvo(`Celular "Celular PHP ${sufixo}" salvo.`));

// Limpa os eventos de execuções anteriores: o início mostra só os 3 próximos.
for (const ev of await (
  await ctx.request.get(BASE + '/api/?r=eventos', { headers: { 'X-Intranet': '1' } })
).json()) {
  await ctx.request.post(BASE + '/api/?r=evento-excluir&id=' + ev.id, {
    headers: { 'X-Intranet': '1' },
  });
}
await ir(page, '/admin/eventos/?novo=1');
form = page.getByRole('dialog', { name: 'Cadastrar evento' });
await form.getByLabel('Título').fill(`Evento PHP ${sufixo}`);
await form.getByLabel('Data e hora').fill(dt(amanha, '14:30'));
await form.getByRole('button', { name: 'Salvar' }).click();
ok('evento salvo', await salvo(`Evento "Evento PHP ${sufixo}" salvo.`));
await ir(page, '/');
ok(
  'evento aparece no início com o horário certo (14:30)',
  (await page.getByText(`Evento PHP ${sufixo}`).count()) > 0 &&
    (await page.getByText(/14:30|14h30/).count()) > 0,
);

// sobreaviso: um período agora (para aparecer no início) e um que cruza com ele (recusado).
// Limpa a escala antes (execuções anteriores deixam períodos).
for (const sv of await (
  await ctx.request.get(BASE + '/api/?r=sobreavisos', { headers: { 'X-Intranet': '1' } })
).json()) {
  await ctx.request.post(BASE + '/api/?r=sobreaviso-excluir&id=' + sv.id, {
    headers: { 'X-Intranet': '1' },
  });
}
await ir(page, '/admin/sobreaviso/?novo=1');
form = page.getByRole('dialog', { name: 'Cadastrar período' });
await form
  .getByLabel('Pessoa')
  .selectOption({ label: /Admin Local/ })
  .catch(async () => {
    const v = await form.locator('select[name=userId] option').nth(1).getAttribute('value');
    await form.getByLabel('Pessoa').selectOption(v);
  });
await form.getByLabel('Telefone').fill('(51) 98888-7777');
const agoraLocal = new Date(Date.now() - 3 * 3_600_000 - 3_600_000); // 1h atrás, no horário de Brasília
await form.getByLabel('Início').fill(agoraLocal.toISOString().slice(0, 16));
await form.getByLabel('Fim').fill(dt(new Date(Date.now() + 2 * 86_400_000), '08:00'));
await form.getByRole('button', { name: 'Salvar' }).click();
ok('período de sobreaviso salvo', await salvo('Sobreaviso de'));
await ir(page, '/admin/sobreaviso/?novo=1');
form = page.getByRole('dialog', { name: 'Cadastrar período' });
const v2 = await form.locator('select[name=userId] option').nth(1).getAttribute('value');
await form.getByLabel('Pessoa').selectOption(v2);
await form.getByLabel('Telefone').fill('(51) 97777-6666');
await form.getByLabel('Início').fill(dt(amanha, '10:00'));
await form.getByLabel('Fim').fill(dt(amanha, '12:00'));
await form.getByRole('button', { name: 'Salvar' }).click();
ok('período que cruza com outro é recusado', await salvo('Cruza com o período de'));
await ir(page, '/ramais/');
ok(
  'quem está de sobreaviso aparece em Ramais',
  (await page.getByText('(51) 98888-7777').count()) > 0,
);

await ir(page, '/admin/banners/?novo=1');
form = page.getByRole('dialog', { name: 'Cadastrar banner' });
await form
  .locator('input[type=file]')
  .setInputFiles({ name: 'b.png', mimeType: 'image/png', buffer: png(1600, 500, [10, 80, 140]) });
await page.waitForTimeout(1000);
await form.getByLabel('Título', { exact: true }).fill(`Banner PHP ${sufixo}`);
await form.getByRole('button', { name: 'Salvar' }).click();
ok('banner com imagem salvo', await salvo(`Banner "Banner PHP ${sufixo}" salvo.`));
await ir(page, '/');
const imgBanner = page.locator('img[src*="tipo=banner"]').first();
ok(
  'banner aparece no início e a imagem carrega',
  (await imgBanner.count()) > 0 && (await larguraNatural(imgBanner)) > 0,
);

// ------------------------------------------------------------- ciclo de vida da conta
await ir(page, '/admin/usuarios/');
const linha = () => page.getByRole('row', { name: new RegExp(`Pessoa PHP ${sufixo}`) });
await linha()
  .getByRole('button', { name: /Ações|Mais/ })
  .click();
await page.getByRole('menuitem', { name: 'Resetar senha' }).click();
await page.getByRole('button', { name: 'Gerar senha temporária' }).click();
const dlg2 = page.getByRole('dialog', { name: 'Senha temporária gerada' });
await dlg2.waitFor({ timeout: 10000 }).catch(() => {});
const senha2 = (
  (await dlg2
    .locator('p.font-mono')
    .textContent()
    .catch(() => '')) ?? ''
).trim();
ok('reset gera outra senha temporária', /^\d{6}$/.test(senha2) && senha2 !== senha1, senha2);
await page
  .getByRole('button', { name: 'Pronto' })
  .click()
  .catch(() => {});
const velha = await sessao(USUARIO, 'Minha-Senha-2026');
ok(
  'depois do reset a senha antiga deixa de valer',
  url(velha.page).startsWith('/login'),
  url(velha.page),
);
await velha.ctx.close();

await linha()
  .getByRole('button', { name: /Ações|Mais/ })
  .click();
await page.getByRole('menuitem', { name: 'Desligar' }).click();
await page.getByRole('button', { name: 'Desligar e apagar', exact: true }).click();
await page
  .getByText(/desligado e apagado/)
  .first()
  .waitFor({ timeout: 10000 })
  .catch(() => {});
await page.waitForTimeout(1500);
ok(
  'desligar APAGA o registro: a pessoa some da lista',
  (await page.getByRole('row', { name: new RegExp(`Pessoa PHP ${sufixo}`) }).count()) === 0,
);
const desligado = await sessao(USUARIO, senha2);
ok('conta apagada não entra', url(desligado.page).startsWith('/login'), url(desligado.page));
await desligado.ctx.close();
// quem já entrou no sistema não some do banco (a auditoria aponta para ele): os dados pessoais são apagados
const lista = await (
  await ctx.request.get(BASE + '/api/?r=usuarios', { headers: { 'X-Intranet': '1' } })
).json();
ok(
  'nenhum dado pessoal da conta apagada continua na lista de usuários',
  !JSON.stringify(lista).includes(USUARIO) &&
    !JSON.stringify(lista).includes(`Pessoa PHP ${sufixo}`),
);
await ir(page, '/admin/auditoria/');
ok(
  'a auditoria continua com o histórico (agora sem o nome da pessoa)',
  (await page.getByText('Usuário removido').count()) > 0,
);

ok('sem erros de script/CSP na sessão do admin', page.erros.length === 0, page.erros.join(' | '));
await ctx.close();
await browser.close();
const certos = resultados.filter(Boolean).length;
console.log(`\n${certos}/${resultados.length} verificações passaram`);
process.exit(certos === resultados.length ? 0 : 1);
