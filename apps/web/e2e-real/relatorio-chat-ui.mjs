// Relatório do chat no navegador: o supervisor vê só o setor e não lê conteúdo; o administrador
// filtra, baixa a planilha e lê as conversas com motivo. Contra o PHP e um banco de TESTE.
//   ADMIN_SENHA=... node apps/web/e2e-real/relatorio-chat-ui.mjs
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
  const r = await ctx.request.post(`${BASE}/api/?${qs}`, { headers: H, data: corpo });
  return r.json().catch(() => ({}));
}
async function pegar(ctx, rota) {
  return (await ctx.request.get(`${BASE}/api/?r=${rota}`, { headers: H })).json();
}
async function criar(admin, usuario, nome, role, setorId) {
  const r = await api(admin.ctx, 'usuario-criar', { nome, username: usuario, role, setorId });
  const j = await janela();
  await api(j.ctx, 'login', { username: usuario, password: r.senhaTemporaria });
  await api(j.ctx, 'trocar-senha', {
    currentPassword: r.senhaTemporaria,
    newPassword: 'Senha-Do-Relatorio-26',
  });
  return j;
}

const admin = await janela();
await api(admin.ctx, 'login', { username: ADMIN, password: ADMIN_SENHA });
const setores = await pegar(admin.ctx, 'setores');
const recepcao = setores.find((s) => s.nome === 'Recepção').id;
const faturamento = setores.find((s) => s.nome === 'Faturamento').id;
const ana = await criar(
  admin,
  `ana.rui${sufixo}`,
  `Ana Relatório ${sufixo}`,
  'FUNCIONARIO',
  recepcao,
);
await criar(admin, `bia.rui${sufixo}`, `Bia Faturamento ${sufixo}`, 'FUNCIONARIO', faturamento);
const sup = await criar(admin, `sup.rui${sufixo}`, `Sup Recepção ${sufixo}`, 'SUPERIOR', recepcao);
const usuarios = await pegar(admin.ctx, 'usuarios');
const idBia = usuarios.find((u) => u.nome === `Bia Faturamento ${sufixo}`).id;
const dm = await api(ana.ctx, 'chat-direta', { userId: idBia });
await api(
  ana.ctx,
  'chat-enviar',
  { conteudo: `Texto reservado ${sufixo}`, clientId: randomUUID() },
  { c: dm.id },
);

// ---------------------------------------------------------------- aviso no chat
await ana.page.goto(`${BASE}/chat/?c=${dm.id}`, { waitUntil: 'networkidle' });
ok(
  'o chat avisa que a gestão acompanha o uso',
  (await ana.page.getByText('a gestão acompanha o uso').count()) > 0,
);

// ---------------------------------------------------------------- supervisor
await sup.page.goto(`${BASE}/admin/chat-relatorio/`, { waitUntil: 'networkidle' });
await sup.page
  .getByText(`Ana Relatório ${sufixo}`)
  .waitFor({ timeout: 10000 })
  .catch(() => {});
ok(
  'o supervisor abre o relatório',
  (await sup.page.getByRole('heading', { name: 'Relatório do chat' }).count()) > 0,
);
ok(
  '...e vê a pessoa do próprio setor',
  (await sup.page.getByText(`Ana Relatório ${sufixo}`).count()) > 0,
);
ok(
  '...mas não a de outro setor',
  (await sup.page.getByText(`Bia Faturamento ${sufixo}`).count()) === 0,
);
ok(
  '...e não tem botão de ver conversas',
  (await sup.page.getByRole('button', { name: /Ver conversas/ }).count()) === 0,
);
ok('...nem filtro de setor', (await sup.page.getByLabel('Setor').count()) === 0);

// ---------------------------------------------------------------- administrador
await admin.page.goto(`${BASE}/admin/`, { waitUntil: 'networkidle' });
await admin.page.getByRole('link', { name: 'Relatório do chat' }).first().click();
await admin.page.waitForURL(/chat-relatorio/);
await admin.page
  .getByText(`Ana Relatório ${sufixo}`)
  .waitFor({ timeout: 10000 })
  .catch(() => {});
ok(
  'o link do painel leva ao relatório',
  (await admin.page.getByText(`Ana Relatório ${sufixo}`).count()) > 0,
);
ok(
  'o administrador vê as pessoas de todos os setores',
  (await admin.page.getByText(`Bia Faturamento ${sufixo}`).count()) > 0,
);
ok(
  'o relatório não mostra o texto das conversas',
  (await admin.page.getByText(`Texto reservado ${sufixo}`).count()) === 0,
);

await admin.page.getByLabel('Setor').selectOption(faturamento);
await admin.page
  .getByText(`Ana Relatório ${sufixo}`)
  .waitFor({ state: 'detached', timeout: 8000 })
  .catch(() => {});
ok(
  'filtrar por setor mostra só ele',
  (await admin.page.getByText(`Ana Relatório ${sufixo}`).count()) === 0 &&
    (await admin.page.getByText(`Bia Faturamento ${sufixo}`).count()) > 0,
);
await admin.page.getByLabel('Setor').selectOption('');
await admin.page
  .getByText(`Ana Relatório ${sufixo}`)
  .waitFor({ timeout: 8000 })
  .catch(() => {});

const [baixou] = await Promise.all([
  admin.page.waitForEvent('download', { timeout: 8000 }).catch(() => null),
  admin.page.getByRole('button', { name: /Baixar planilha/ }).click(),
]);
ok('baixa a planilha .csv', !!baixou && /^uso-do-chat_.*\.csv$/.test(baixou.suggestedFilename()));
if (baixou) {
  const { readFile } = await import('node:fs/promises');
  const txt = await readFile(await baixou.path(), 'utf8');
  ok(
    '...com acentos (BOM) e colunas separadas por ";"',
    txt.startsWith('﻿Nome;Usuário;') && txt.includes(`Ana Relatório ${sufixo}`),
  );
}

// ler as conversas: exige motivo
await admin.page.getByRole('button', { name: `Ver conversas de Ana Relatório ${sufixo}` }).click();
const dlg = admin.page.getByRole('dialog');
ok(
  'avisa que a consulta fica registrada',
  (await dlg.getByText('fica registrada na auditoria').count()) > 0,
);
ok(
  'o botão só habilita com o motivo escrito',
  await dlg.getByRole('button', { name: 'Ver conversas' }).isDisabled(),
);
await dlg.getByLabel('Motivo da consulta').fill('Apuração de uso indevido');
await dlg.getByRole('button', { name: 'Ver conversas' }).click();
await dlg
  .getByText(`Texto reservado ${sufixo}`)
  .waitFor({ timeout: 8000 })
  .catch(() => {});
ok('lê a conversa com o texto', (await dlg.getByText(`Texto reservado ${sufixo}`).count()) > 0);
await admin.page.keyboard.press('Escape');

const aud = await pegar(admin.ctx, 'auditoria&acao=CONSULTAR');
ok(
  'a consulta aparece na auditoria',
  aud.some((a) => a.alvo === `Ana Relatório ${sufixo}`),
);

for (const [n, j] of [
  ['admin', admin],
  ['supervisor', sup],
  ['funcionária', ana],
]) {
  ok(`sem erros de JavaScript (${n})`, j.page.erros.length === 0, j.page.erros.join(' | '));
}
await admin.page.screenshot({ path: process.env.CAPTURA ?? 'relatorio-chat.png' }).catch(() => {});

await browser.close();
console.log(falhas === 0 ? '\nTudo certo.' : `\n${falhas} verificação(ões) falharam.`);
process.exit(falhas === 0 ? 0 : 1);
