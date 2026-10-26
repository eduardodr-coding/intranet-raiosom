// Visualizador de anexos do chat: tela quase cheia, zoom, baixar, e o menu "…" da mensagem.
// Contra o PHP e um banco de TESTE.   ADMIN_SENHA=... node apps/web/e2e-real/chat-visualizador.mjs
import { randomUUID } from 'node:crypto';
import { chromium } from '@playwright/test';
import { png } from './arquivos-teste.mjs';

const ORIGEM = process.env.ORIGEM ?? 'http://localhost:8080';
const BASE = ORIGEM + '/intranet';
const ADMIN = process.env.ADMIN_USUARIO ?? 'admin.local';
const ADMIN_SENHA = process.env.ADMIN_SENHA ?? 'Nova-Senha-Forte-1';
const sufixo = Date.now().toString(36).slice(-5);
const H = { 'X-Intranet': '1' };

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL ?? 'msedge' });
let falhas = 0;
const ok = (nome, cond, detalhe = '') => {
  if (!cond) falhas++;
  console.log(`${cond ? 'OK   ' : 'FALHA'} ${nome}${detalhe ? ' — ' + detalhe : ''}`);
};
async function janela() {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
  });
  const page = await ctx.newPage();
  page.erros = [];
  page.on('pageerror', (e) => page.erros.push(e.message.slice(0, 200)));
  return { ctx, page };
}
async function api(ctx, rota, corpo, params = {}) {
  const qs = new URLSearchParams({ r: rota, ...params });
  const r = await ctx.request.post(`${BASE}/api/?${qs}`, {
    headers: H,
    ...(corpo?.arquivos ? { multipart: corpo } : { data: corpo }),
  });
  return r.json().catch(() => ({}));
}

const admin = await janela();
await api(admin.ctx, 'login', { username: ADMIN, password: ADMIN_SENHA });
const u = await api(admin.ctx, 'usuario-criar', {
  nome: `Vera Viewer ${sufixo}`,
  username: `vera.view${sufixo}`,
  role: 'FUNCIONARIO',
});
const vera = await janela();
await api(vera.ctx, 'login', { username: `vera.view${sufixo}`, password: u.senhaTemporaria });
await api(vera.ctx, 'trocar-senha', {
  currentPassword: u.senhaTemporaria,
  newPassword: 'Senha-Do-Viewer-26',
});
const pessoas = await (
  await admin.ctx.request.get(`${BASE}/api/?r=usuarios`, { headers: H })
).json();
const idVera = pessoas.find((p) => p.nome === `Vera Viewer ${sufixo}`).id;
const dm = await api(admin.ctx, 'chat-direta', { userId: idVera });
await api(
  admin.ctx,
  'chat-enviar',
  {
    conteudo: `Confere o anexo ${sufixo}`,
    clientId: randomUUID(),
    arquivos: { name: 'cartaz.png', mimeType: 'image/png', buffer: png(900, 1200, [20, 90, 160]) },
  },
  { c: dm.id },
);

await vera.page.goto(`${BASE}/chat/?c=${dm.id}`, { waitUntil: 'networkidle' });
await vera.page
  .getByRole('log', { name: 'Mensagens' })
  .getByText(`Confere o anexo ${sufixo}`)
  .waitFor({ timeout: 10000 });

// ------------------------------------------------------------- menu dos 3 pontos
const balao = vera.page
  .getByRole('log', { name: 'Mensagens' })
  .locator('li', { hasText: `Confere o anexo ${sufixo}` });
await balao.locator('p', { hasText: 'Confere o anexo' }).hover();
const pontos = balao.getByRole('button', { name: 'Mais opções da mensagem' });
const bBalao = await balao.locator('div.rounded-\\[12px\\]').first().boundingBox();
const bPontos = await pontos.boundingBox();
ok(
  'os 3 pontos ficam AO LADO do balão, sem cobrir texto, imagem ou emoji',
  bBalao &&
    bPontos &&
    (bPontos.x >= bBalao.x + bBalao.width - 1 || bPontos.x + bPontos.width <= bBalao.x + 1),
  JSON.stringify({ bBalao, bPontos }),
);
await pontos.click();
const menu = balao.getByRole('menu');
ok(
  'o menu tem "Baixar anexo"',
  (await menu.getByRole('menuitem', { name: 'Baixar anexo' }).count()) === 1,
);
const [dl1] = await Promise.all([
  vera.page.waitForEvent('download', { timeout: 8000 }).catch(() => null),
  menu.getByRole('menuitem', { name: 'Baixar anexo' }).click(),
]);
ok(
  'baixar pelo menu entrega o arquivo com o nome certo',
  dl1?.suggestedFilename() === 'cartaz.png',
);

// ------------------------------------------------------------- bolha pequena (poucas letras)
await api(admin.ctx, 'chat-enviar', { conteudo: 'ok!', clientId: randomUUID() }, { c: dm.id });
const liEmoji = vera.page.getByRole('log', { name: 'Mensagens' }).locator('li', { hasText: 'ok!' });
const emoji = liEmoji.locator('div[class*="rounded-[12px]"]').first();
await emoji.waitFor({ timeout: 10000 });
const bolha = await emoji.boundingBox();
await vera.page.mouse.move(bolha.x + bolha.width / 2, bolha.y + bolha.height / 2);
const botao = liEmoji.getByRole('button', { name: 'Mais opções da mensagem' });
await botao.waitFor({ state: 'visible' });
const bb = await botao.boundingBox();
ok(
  'bolha pequena: os 3 pontos não cobrem o texto',
  bb.x >= bolha.x + bolha.width || bb.x + bb.width <= bolha.x,
  JSON.stringify({ bolha, bb }),
);
// caminho real do mouse, da bolha até o botão, sem a barra sumir no meio
await vera.page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2, { steps: 12 });
await vera.page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2);
ok(
  '...e dá para chegar ao botão com o mouse e abrir o menu',
  (await liEmoji.getByRole('menu').count()) === 1,
);
await vera.page.keyboard.press('Escape');

// ------------------------------------------------------------- visualizador
await balao.getByRole('button', { name: /Abrir imagem cartaz.png/ }).click();
const v = vera.page.getByRole('dialog', { name: /cartaz.png/ });
await v.waitFor({ timeout: 5000 });
const caixa = await v.boundingBox();
ok(
  'abre em tela quase cheia',
  caixa.width >= 1400 && caixa.height >= 880,
  `${caixa.width}x${caixa.height}`,
);
const img = v.locator('img');
await img.waitFor();
const h1 = (await img.boundingBox()).height;
ok('a imagem ocupa quase toda a altura da tela', h1 > 700, String(Math.round(h1)));

await v.getByRole('button', { name: 'Aproximar' }).click();
await vera.page.waitForTimeout(300);
const h2 = (await img.boundingBox()).height;
ok('aproximar aumenta a imagem', h2 > h1 * 1.2, `${Math.round(h1)} -> ${Math.round(h2)}`);
ok('mostra a porcentagem do zoom', (await v.getByText('125%').count()) === 1);
await v.getByRole('button', { name: 'Afastar' }).click();
await vera.page.waitForTimeout(300);
ok('afastar volta ao tamanho que cabe', (await v.getByText('100%').count()) === 1);

await img.dblclick();
await vera.page.waitForTimeout(300);
ok('duplo clique amplia', (await v.getByText('250%').count()) === 1);
const antes = await img.boundingBox();
await vera.page.mouse.move(700, 500);
await vera.page.mouse.down();
await vera.page.mouse.move(600, 440, { steps: 5 });
await vera.page.mouse.up();
const depois = await img.boundingBox();
ok('ampliada, dá para arrastar a imagem', Math.abs(depois.x - antes.x) > 50);
await v.getByRole('button', { name: 'Ajustar à tela' }).click();
await vera.page.waitForTimeout(300);
ok('"ajustar à tela" volta ao 100%', (await v.getByText('100%').count()) === 1);

await vera.page.mouse.move(720, 500);
await vera.page.mouse.wheel(0, -300);
await vera.page.waitForTimeout(300);
ok('a roda do mouse dá zoom', (await v.getByText('100%').count()) === 0);

const [dl2] = await Promise.all([
  vera.page.waitForEvent('download', { timeout: 8000 }).catch(() => null),
  v.getByRole('button', { name: /Baixar cartaz.png/ }).click(),
]);
ok('o botão Baixar do visualizador entrega o arquivo', dl2?.suggestedFilename() === 'cartaz.png');

await vera.page.keyboard.press('Escape');
await v.waitFor({ state: 'hidden', timeout: 3000 }).catch(() => {});
ok('Esc fecha o visualizador', (await v.isVisible()) === false);
await vera.page.screenshot({ path: process.env.CAPTURA ?? 'chat-visualizador.png' });

ok('sem erros de JavaScript', vera.page.erros.length === 0, vera.page.erros.join(' | '));
await browser.close();
console.log(falhas === 0 ? '\nTudo certo.' : `\n${falhas} verificação(ões) falharam.`);
process.exit(falhas === 0 ? 0 : 1);
