// Conversa aberta não pode continuar "não lida", mesmo se o aviso de leitura falhar.
// Contra o PHP e um banco de TESTE.   ADMIN_SENHA=... node apps/web/e2e-real/chat-nao-lidas.mjs
import { randomUUID } from 'node:crypto';
import { chromium } from '@playwright/test';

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
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  return { ctx, page: await ctx.newPage() };
}
async function api(ctx, rota, corpo, params = {}) {
  const qs = new URLSearchParams({ r: rota, ...params });
  const r = await ctx.request.post(`${BASE}/api/?${qs}`, { headers: H, data: corpo });
  return r.json().catch(() => ({}));
}
async function criar(admin, usuario, nome) {
  const r = await api(admin.ctx, 'usuario-criar', { nome, username: usuario, role: 'FUNCIONARIO' });
  const j = await janela();
  await api(j.ctx, 'login', { username: usuario, password: r.senhaTemporaria });
  await api(j.ctx, 'trocar-senha', {
    currentPassword: r.senhaTemporaria,
    newPassword: 'Senha-Nao-Lidas-26',
  });
  return j;
}

const admin = await janela();
await api(admin.ctx, 'login', { username: ADMIN, password: ADMIN_SENHA });
const ana = await criar(admin, `ana.nl${sufixo}`, `Ana Lida ${sufixo}`);
const bia = await criar(admin, `bia.nl${sufixo}`, `Bia Envia ${sufixo}`);
const pessoas = await (
  await admin.ctx.request.get(`${BASE}/api/?r=usuarios`, { headers: H })
).json();
const idAna = pessoas.find((p) => p.nome === `Ana Lida ${sufixo}`).id;
const conv = (await api(bia.ctx, 'chat-direta', { userId: idAna })).id;

// o aviso de leitura falha nas 2 primeiras vezes
let tentativas = 0;
await ana.page.route('**/api/?r=chat-lido*', (rota) => {
  tentativas++;
  return tentativas <= 2 ? rota.abort() : rota.continue();
});

await ana.page.goto(`${BASE}/chat/?c=${conv}`, { waitUntil: 'networkidle' });
await api(
  bia.ctx,
  'chat-enviar',
  { conteudo: `Oi Ana ${sufixo}`, clientId: randomUUID() },
  { c: conv },
);
await ana.page
  .getByRole('log', { name: 'Mensagens' })
  .getByText(`Oi Ana ${sufixo}`)
  .waitFor({ timeout: 12000 });

const resumo = async () =>
  (
    await (await ana.ctx.request.get(`${BASE}/api/?r=chat-sync`, { headers: H })).json()
  ).conversas.find((c) => c.id === conv);
for (let i = 0; i < 20 && tentativas < 1; i++) await ana.page.waitForTimeout(500);
const antes = await resumo();
ok(
  'com o aviso falhando, a conversa ainda aparece como não lida',
  antes.naoLidas === 1 && tentativas >= 1,
  `naoLidas=${antes.naoLidas} tentativas=${tentativas}`,
);

// a rede de segurança tenta de novo e acaba zerando
let zerou = false;
for (let i = 0; i < 12 && !zerou; i++) {
  await ana.page.waitForTimeout(2000);
  zerou = (await resumo()).naoLidas === 0;
}
ok(
  'o chat insiste e a conversa aberta deixa de aparecer como não lida',
  zerou,
  `tentativas: ${tentativas}`,
);

// e o número da lista na tela some
const badge = ana.page.locator('a[href*="c=' + conv + '"]').getByText('1', { exact: true });
ok('a bolinha "1" some da lista', (await badge.count()) === 0);

await browser.close();
console.log(falhas === 0 ? '\nTudo certo.' : `\n${falhas} verificação(ões) falharam.`);
process.exit(falhas === 0 ? 0 : 1);
