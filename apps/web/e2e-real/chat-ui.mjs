// Chat no navegador: DUAS pessoas (janelas separadas) conversando de verdade, contra o PHP e um banco
// de TESTE. Antes: `pnpm --filter @intranet/web empacotar` e o servidor de teste na porta 8080.
//   ADMIN_SENHA=... node apps/web/e2e-real/chat-ui.mjs
import { chromium } from '@playwright/test';
import { png } from './arquivos-teste.mjs';

const ORIGEM = process.env.ORIGEM ?? 'http://localhost:8080';
const BASE = ORIGEM + '/intranet';
const ADMIN = process.env.ADMIN_USUARIO ?? 'admin.local';
const ADMIN_SENHA = process.env.ADMIN_SENHA ?? 'Nova-Senha-Forte-1';
const sufixo = Date.now().toString(36).slice(-5);
const ANA = `Ana Tela ${sufixo}`;
const BRUNO = `Bruno Tela ${sufixo}`;

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL ?? 'msedge' });
let falhas = 0;
const ok = (nome, cond, detalhe = '') => {
  if (!cond) falhas++;
  console.log(`${cond ? 'OK   ' : 'FALHA'} ${nome}${detalhe ? ' — ' + detalhe : ''}`);
};
const H = { 'X-Intranet': '1' };

async function janela(largura = 1440, altura = 900) {
  const ctx = await browser.newContext({ viewport: { width: largura, height: altura } });
  const page = await ctx.newPage();
  page.erros = [];
  page.on('pageerror', (e) => page.erros.push(e.message.slice(0, 200)));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/401|409|Failed to load resource/.test(m.text())) {
      page.erros.push(m.text().slice(0, 200));
    }
  });
  return { ctx, page };
}

async function api(ctx, rota, corpo, params = {}) {
  const qs = new URLSearchParams({ r: rota, ...params });
  const r = await ctx.request.post(`${BASE}/api/?${qs}`, { headers: H, data: corpo });
  return r.json().catch(() => ({}));
}

async function criarPessoa(admin, nome, usuario) {
  const r = await api(admin.ctx, 'usuario-criar', { nome, username: usuario, role: 'FUNCIONARIO' });
  const j = await janela();
  await api(j.ctx, 'login', { username: usuario, password: r.senhaTemporaria });
  await api(j.ctx, 'trocar-senha', {
    currentPassword: r.senhaTemporaria,
    newPassword: 'Senha-Do-Chat-2026',
  });
  return j;
}

const admin = await janela();
await api(admin.ctx, 'login', { username: ADMIN, password: ADMIN_SENHA });
const ana = await criarPessoa(admin, ANA, `ana.tela${sufixo}`);
const bruno = await criarPessoa(admin, BRUNO, `bruno.tela${sufixo}`);

const irAoChat = (j, caminho = '/chat/') =>
  j.page.goto(BASE + caminho, { waitUntil: 'networkidle' });
const caixa = (p) => p.getByPlaceholder('Digite uma mensagem');
const enviar = async (p, texto) => {
  await caixa(p).fill(texto);
  await p.getByRole('button', { name: 'Enviar', exact: true }).click();
};

// ------------------------------------------------------------- Ana começa a conversa
await irAoChat(bruno); // o Bruno já fica com o chat aberto, na lista
await irAoChat(ana);
await ana.page.getByRole('button', { name: 'Nova conversa' }).first().click();
const dlg = ana.page.getByRole('dialog', { name: 'Nova conversa' });
await dlg.getByPlaceholder('Buscar por nome ou setor').fill(BRUNO);
await dlg.getByRole('button', { name: new RegExp(BRUNO) }).click();
await ana.page.waitForURL(/chat\/\?c=/);
await enviar(ana.page, 'Oi Bruno, tudo bem?');
await ana.page.getByText('Oi Bruno, tudo bem?').waitFor({ timeout: 10000 });
ok(
  'Ana abre a conversa com o Bruno e a mensagem dela aparece',
  (await ana.page.getByText('Oi Bruno, tudo bem?').count()) > 0,
);
await ana.page
  .getByText('✓ Enviada')
  .waitFor({ timeout: 10000 })
  .catch(() => {});
ok(
  '...e fica como "Enviada" (confirmada pelo servidor)',
  (await ana.page.getByText('✓ Enviada').count()) > 0,
);

// ------------------------------------------------------------- Bruno recebe sem recarregar
const itemAna = bruno.page.getByRole('link', { name: new RegExp(`${ANA}.*1 não lidas`) });
await itemAna.waitFor({ timeout: 15000 }).catch(() => {});
ok(
  'Bruno vê a conversa da Ana na lista, com "1 não lida", sem recarregar a página',
  (await itemAna.count()) > 0,
);
const tituloAntes = await bruno.page.title();
ok('o número de não lidas aparece no título da aba', /^\(1\)/.test(tituloAntes), tituloAntes);
await itemAna.click();
await bruno.page.getByText('Oi Bruno, tudo bem?').waitFor({ timeout: 10000 });
ok('Bruno abre e lê a mensagem', (await bruno.page.getByText('Oi Bruno, tudo bem?').count()) > 0);
await bruno.page.waitForTimeout(4500);
ok(
  '...e depois de ler, o contador some do título',
  !/^\(\d+\)/.test(await bruno.page.title()),
  await bruno.page.title(),
);

await enviar(bruno.page, 'Tudo ótimo! Segue a imagem.');
await bruno.page.getByText('Tudo ótimo! Segue a imagem.').waitFor();

// ------------------------------------------------------------- Ana recebe e vê "Visto"
await ana.page
  .getByText('Tudo ótimo! Segue a imagem.')
  .waitFor({ timeout: 15000 })
  .catch(() => {});
ok(
  'Ana recebe a resposta do Bruno sem recarregar',
  (await ana.page.getByText('Tudo ótimo! Segue a imagem.').count()) > 0,
);
ok('Ana vê "Visto" na mensagem dela', (await ana.page.getByText('✓✓ Visto').count()) > 0);

// ------------------------------------------------------------- imagem
await ana.page
  .locator('input[type=file]')
  .first()
  .setInputFiles({
    name: 'foto.png',
    mimeType: 'image/png',
    buffer: png(900, 600, [20, 90, 160]),
  });
await ana.page.getByRole('button', { name: 'Enviar', exact: true }).click();
const img = bruno.page.locator('img[src*="chat-arquivo"]').first();
await img.waitFor({ timeout: 15000 }).catch(() => {});
ok(
  'Bruno recebe a imagem e ela carrega',
  (await img.count()) > 0 &&
    (await img.evaluate((i) => i.complete && i.naturalWidth > 0).catch(() => false)),
);

// ------------------------------------------------------------- editar e apagar
await ana.page.getByText('Oi Bruno, tudo bem?').hover();
await ana.page.getByRole('button', { name: 'Mais opções da mensagem' }).first().click();
await ana.page.getByRole('menuitem', { name: 'Editar' }).click();
await caixa(ana.page).fill('Oi Bruno, tudo bem com você?');
await ana.page.getByRole('button', { name: 'Salvar edição' }).click();
await ana.page.getByText('Oi Bruno, tudo bem com você?').waitFor({ timeout: 10000 });
ok(
  'Ana edita a própria mensagem e aparece "(editada)"',
  (await ana.page.getByText('(editada)').count()) > 0,
);
await bruno.page
  .getByText('Oi Bruno, tudo bem com você?')
  .waitFor({ timeout: 15000 })
  .catch(() => {});
ok(
  'a edição chega ao Bruno sem recarregar',
  (await bruno.page.getByText('Oi Bruno, tudo bem com você?').count()) > 0,
);

await ana.page.getByText('Oi Bruno, tudo bem com você?').hover();
await ana.page.getByRole('button', { name: 'Mais opções da mensagem' }).first().click();
await ana.page.getByRole('menuitem', { name: 'Excluir' }).click();
await ana.page.getByRole('button', { name: 'Excluir', exact: true }).click();
await bruno.page
  .getByText('Mensagem apagada')
  .first()
  .waitFor({ timeout: 15000 })
  .catch(() => {});
ok(
  'apagar: o Bruno vê "Mensagem apagada"',
  (await bruno.page.getByText('Mensagem apagada').count()) > 0,
);
ok(
  '...e o texto original some para ele',
  (await bruno.page.getByText('Oi Bruno, tudo bem com você?').count()) === 0,
);

// ------------------------------------------------------------- o que não existe ainda não aparece
await bruno.page.getByText('Tudo ótimo! Segue a imagem.').hover();
ok(
  'sem reações nem "Responder" (o servidor ainda não grava isso)',
  (await bruno.page.getByRole('button', { name: /Reagir com/ }).count()) === 0,
);
ok(
  'sem "Fixar" e "Silenciar" falsos',
  (await bruno.page.getByRole('button', { name: /Mais opções da conversa/ }).count()) === 0,
);

// ------------------------------------------------------------- persistência
await ana.page.reload({ waitUntil: 'networkidle' });
await ana.page
  .getByText('Tudo ótimo! Segue a imagem.')
  .waitFor({ timeout: 10000 })
  .catch(() => {});
ok(
  'depois de recarregar, a conversa continua lá',
  (await ana.page.getByText('Tudo ótimo! Segue a imagem.').count()) > 0,
);

// ------------------------------------------------------------- grupo (só quem tem permissão cria)
await ana.page.goto(BASE + '/chat/', { waitUntil: 'networkidle' });
await ana.page.getByRole('button', { name: 'Nova conversa' }).first().click();
const abasDaAna = await ana.page.getByRole('tab', { name: 'Grupo' }).count();
await ana.page.keyboard.press('Escape');
ok('funcionário não vê a opção de criar grupo', abasDaAna === 0);

await irAoChat(admin);
await admin.page.getByRole('button', { name: 'Nova conversa' }).first().click();
await admin.page
  .getByRole('dialog', { name: 'Nova conversa' })
  .getByRole('tab', { name: 'Grupo' })
  .click();
const dg = admin.page.getByRole('dialog', { name: 'Novo grupo' });
await dg.getByPlaceholder('Ex.: Recepção Gravataí').fill(`Equipe ${sufixo}`);
await dg.getByPlaceholder('Buscar por nome ou setor').fill('Tela ' + sufixo);
await dg.getByRole('checkbox', { name: new RegExp(ANA) }).check();
await dg.getByRole('checkbox', { name: new RegExp(BRUNO) }).check();
await dg.getByRole('button', { name: 'Criar grupo' }).click();
await admin.page.waitForURL(/chat\/\?c=/, { timeout: 10000 }).catch(() => {});
ok('admin cria o grupo e entra nele', /chat\/\?c=/.test(admin.page.url()));
await enviar(admin.page, 'Bem-vindos ao grupo!');
const grupoDaAna = ana.page.getByRole('link', { name: new RegExp(`Equipe ${sufixo}`) });
await grupoDaAna.waitFor({ timeout: 15000 }).catch(() => {});
ok('os membros veem o grupo novo na lista, sem recarregar', (await grupoDaAna.count()) > 0);

// ------------------------------------------------------------- celular
const cel = await janela(390, 800);
await api(cel.ctx, 'login', { username: `ana.tela${sufixo}`, password: 'Senha-Do-Chat-2026' });
await cel.page.goto(BASE + '/chat/', { waitUntil: 'networkidle' });
const itemCel = cel.page.getByRole('link', { name: new RegExp(BRUNO) });
await itemCel.waitFor({ timeout: 10000 }).catch(() => {});
ok('no celular a lista ocupa a tela', await itemCel.isVisible().catch(() => false));
await itemCel.click();
await cel.page
  .getByText('Tudo ótimo! Segue a imagem.')
  .waitFor({ timeout: 10000 })
  .catch(() => {});
ok(
  '...e ao abrir a conversa ela aparece com o botão de voltar',
  (await cel.page.getByText('Tudo ótimo! Segue a imagem.').count()) > 0 &&
    (await cel.page.getByRole('link', { name: 'Voltar para as conversas' }).count()) > 0,
);
const imgCel = cel.page.locator('img[src*="chat-arquivo"]').first();
await imgCel.scrollIntoViewIfNeeded().catch(() => {});
await cel.page.waitForTimeout(1500);
ok(
  'no celular a imagem da conversa também carrega',
  (await imgCel.count()) > 0 &&
    (await imgCel.evaluate((i) => i.complete && i.naturalWidth > 0).catch(() => false)),
);
await cel.page.screenshot({ path: process.env.CAPTURA_CEL ?? 'chat-celular.png' }).catch(() => {});

for (const [nome, j] of [
  ['Ana', ana],
  ['Bruno', bruno],
  ['admin', admin],
  ['celular', cel],
]) {
  ok(`sem erros de JavaScript (${nome})`, j.page.erros.length === 0, j.page.erros.join(' | '));
}
await ana.page.screenshot({ path: process.env.CAPTURA_ANA ?? 'chat-ana.png' }).catch(() => {});

await browser.close();
console.log(falhas === 0 ? '\nTudo certo.' : `\n${falhas} verificação(ões) falharam.`);
process.exit(falhas === 0 ? 0 : 1);
