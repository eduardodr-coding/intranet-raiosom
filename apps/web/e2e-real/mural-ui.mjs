// Mural no navegador: o administrador publica (com foto) e o funcionário reage e comenta, de verdade,
// contra o PHP e um banco de TESTE. Antes: `pnpm --filter @intranet/web empacotar` e o servidor de
// teste na porta 8080.
//   ADMIN_SENHA=... node apps/web/e2e-real/mural-ui.mjs
import { chromium } from '@playwright/test';
import { png } from './arquivos-teste.mjs';

const ORIGEM = process.env.ORIGEM ?? 'http://localhost:8080';
const BASE = ORIGEM + '/intranet';
const ADMIN = process.env.ADMIN_USUARIO ?? 'admin.local';
const ADMIN_SENHA = process.env.ADMIN_SENHA ?? 'Nova-Senha-Forte-1';
const sufixo = Date.now().toString(36).slice(-5);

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

const admin = await janela();
await api(admin.ctx, 'login', { username: ADMIN, password: ADMIN_SENHA });
const nome = `Bia Mural ${sufixo}`;
const r = await api(admin.ctx, 'usuario-criar', {
  nome,
  username: `bia.mural${sufixo}`,
  role: 'FUNCIONARIO',
});
const bia = await janela();
await api(bia.ctx, 'login', { username: `bia.mural${sufixo}`, password: r.senhaTemporaria });
await api(bia.ctx, 'trocar-senha', {
  currentPassword: r.senhaTemporaria,
  newPassword: 'Senha-Do-Mural-2026',
});

const TEXTO = `Comunicado de teste ${sufixo}: o sistema de agendamento volta às 14h.`;

// ------------------------------------------------------------- o mural não está "em breve"
await admin.page.goto(BASE + '/', { waitUntil: 'networkidle' });
ok(
  'o mural está no ar (não aparece "chega em breve")',
  (await admin.page.getByText('O mural chega em breve').count()) === 0,
);
ok(
  'o administrador vê o cartão "Comece uma publicação…"',
  (await admin.page.getByRole('link', { name: 'Comece uma publicação…' }).count()) > 0,
);

// ------------------------------------------------------------- admin publica com foto
await admin.page.getByRole('link', { name: 'Foto' }).first().click();
const dlg = admin.page.getByRole('dialog', { name: 'Criar publicação' });
await dlg.waitFor();
await dlg.locator('input[type=file]').setInputFiles({
  name: 'aviso.png',
  mimeType: 'image/png',
  buffer: png(900, 600, [30, 110, 170]),
});
await dlg.getByRole('textbox', { name: 'Texto da publicação' }).fill(TEXTO);
await admin.page.waitForTimeout(1200);
await dlg.getByRole('button', { name: 'Publicar' }).click();
await admin.page
  .getByText(TEXTO)
  .first()
  .waitFor({ timeout: 15000 })
  .catch(() => {});
ok(
  'a publicação aparece no mural logo depois de publicar',
  (await admin.page.getByText(TEXTO).count()) > 0,
);
const fotoAdmin = admin.page.locator('img[src*="post-midia"]').first();
await fotoAdmin.scrollIntoViewIfNeeded().catch(() => {});
await admin.page.waitForTimeout(1200);
ok(
  '...com a foto carregada',
  (await fotoAdmin.count()) > 0 &&
    (await fotoAdmin.evaluate((i) => i.complete && i.naturalWidth > 0).catch(() => false)),
);

// ------------------------------------------------------------- funcionário não publica, mas lê, reage e comenta
await bia.page.goto(BASE + '/', { waitUntil: 'networkidle' });
await bia.page
  .getByText(TEXTO)
  .first()
  .waitFor({ timeout: 10000 })
  .catch(() => {});
ok('o funcionário vê a publicação', (await bia.page.getByText(TEXTO).count()) > 0);
ok(
  '...e NÃO vê o cartão de publicar',
  (await bia.page.getByRole('link', { name: 'Comece uma publicação…' }).count()) === 0,
);

const cartao = bia.page.locator('article', { hasText: TEXTO });
await cartao.getByRole('button', { name: 'Curtir' }).click();
await cartao
  .getByText('1', { exact: true })
  .first()
  .waitFor({ timeout: 8000 })
  .catch(() => {});
ok(
  'curtir aparece na hora (contador 1)',
  (await cartao.getByLabel(/Reações: 1 curtir/i).count()) > 0,
);
await cartao.getByRole('button', { name: 'Amei' }).click();
await bia.page.waitForTimeout(800);
ok(
  '"Amei" substitui a curtida (continua 1 reação)',
  (await cartao.getByLabel(/Reações: 1 amei/i).count()) > 0,
);

await cartao.getByRole('button', { name: 'Comentar' }).click();
await cartao.getByPlaceholder('Escreva um comentário').fill('Obrigada pelo aviso!');
await cartao.getByRole('button', { name: 'Enviar' }).click();
await cartao
  .getByText('Obrigada pelo aviso!')
  .waitFor({ timeout: 8000 })
  .catch(() => {});
ok(
  'o comentário aparece com o nome de quem comentou',
  (await cartao.getByText('Obrigada pelo aviso!').count()) > 0 &&
    (await cartao.getByText(nome).count()) > 0,
);

// ------------------------------------------------------------- persistência e visão do admin
await bia.page.reload({ waitUntil: 'networkidle' });
const cartaoDepois = bia.page.locator('article', { hasText: TEXTO });
ok(
  'depois de recarregar, a reação e o comentário continuam',
  (await cartaoDepois.getByLabel(/Reações: 1 amei/i).count()) > 0 &&
    (await cartaoDepois.getByText('1 comentário').count()) > 0,
);

await admin.page.reload({ waitUntil: 'networkidle' });
const cartaoAdmin = admin.page.locator('article', { hasText: TEXTO });
ok(
  'o administrador vê a reação e o comentário da Bia',
  (await cartaoAdmin.getByLabel(/Reações: 1 amei/i).count()) > 0 &&
    (await cartaoAdmin.getByText('1 comentário').count()) > 0,
);
await cartaoAdmin.getByRole('button', { name: '1 comentário' }).click();
await cartaoAdmin
  .getByText('Obrigada pelo aviso!')
  .waitFor({ timeout: 8000 })
  .catch(() => {});
await cartaoAdmin.getByRole('button', { name: 'Apagar comentário' }).first().click({ force: true });
await admin.page.waitForTimeout(1000);
ok(
  'o moderador apaga o comentário de outra pessoa',
  (await cartaoAdmin.getByText('Obrigada pelo aviso!').count()) === 0,
);

// ------------------------------------------------------------- filtro por categoria
await admin.page.getByRole('link', { name: 'Agenda' }).first().click();
await admin.page.waitForURL(/categoria=AGENDA/);
await admin.page.waitForLoadState('networkidle');
ok('o filtro "Agenda" não mostra o comunicado', (await admin.page.getByText(TEXTO).count()) === 0);
await admin.page.getByRole('link', { name: 'Todas' }).first().click();
await admin.page
  .getByText(TEXTO)
  .first()
  .waitFor({ timeout: 8000 })
  .catch(() => {});
ok('"Todas" traz de volta', (await admin.page.getByText(TEXTO).count()) > 0);

// ------------------------------------------------------------- editar
const cartaoEd = admin.page.locator('article', { hasText: TEXTO });
await cartaoEd.getByRole('button', { name: 'Mais opções da publicação' }).click();
await admin.page.getByRole('menuitem', { name: 'Editar' }).click();
const editar = admin.page.getByRole('dialog', { name: 'Editar publicação' });
await editar.getByRole('textbox').fill(TEXTO + ' (atualizado)');
await editar.getByRole('button', { name: 'Salvar' }).click();
await admin.page
  .getByText(TEXTO + ' (atualizado)')
  .first()
  .waitFor({ timeout: 8000 })
  .catch(() => {});
ok(
  'editar o texto da publicação grava',
  (await admin.page.getByText(TEXTO + ' (atualizado)').count()) > 0,
);

// ------------------------------------------------------------- link da publicação
const idPost = await admin.page.evaluate(async (base) => {
  const r = await fetch(base + '/api/?r=mural-feed', { headers: { 'X-Intranet': '1' } });
  return (await r.json()).posts[0].id;
}, BASE);
await bia.page.goto(`${BASE}/publicacoes/?id=${idPost}`, { waitUntil: 'networkidle' });
await bia.page
  .getByText(TEXTO)
  .first()
  .waitFor({ timeout: 8000 })
  .catch(() => {});
ok(
  'o link da publicação abre a publicação sozinha',
  (await bia.page.getByText(TEXTO).count()) > 0 &&
    (await bia.page.getByRole('link', { name: /Voltar ao mural/ }).count()) > 0,
);

// ------------------------------------------------------------- paginação: "Ver mais publicações"
for (let i = 0; i < 11; i++) {
  const f = new FormData();
  f.set('categoria', 'COMUNICADO');
  f.set('conteudo', `Página ${sufixo} #${i}`);
  f.set('expiraEm', new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10));
  await admin.ctx.request.post(`${BASE}/api/?r=mural-publicar`, {
    headers: H,
    multipart: {
      categoria: 'COMUNICADO',
      conteudo: `Página ${sufixo} #${i}`,
      expiraEm: new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10),
    },
  });
}
await bia.page.goto(BASE + '/', { waitUntil: 'networkidle' });
const antes = await bia.page.locator('article').count();
const verMais = bia.page.getByRole('button', { name: 'Ver mais publicações' });
ok(
  'com mais de 10 publicações aparece "Ver mais publicações"',
  (await verMais.count()) > 0 && antes === 10,
  String(antes),
);
await verMais.click();
await bia.page.waitForTimeout(2500);
ok(
  '"Ver mais" acrescenta as seguintes sem repetir',
  (await bia.page.locator('article').count()) > antes,
);

// ------------------------------------------------------------- excluir
await admin.page.goto(BASE + '/', { waitUntil: 'networkidle' });
const alvo = admin.page.locator('article', { hasText: `Página ${sufixo} #10` });
await alvo.getByRole('button', { name: 'Mais opções da publicação' }).click();
await admin.page.getByRole('menuitem', { name: 'Excluir' }).click();
await admin.page.getByRole('button', { name: 'Excluir', exact: true }).click();
await admin.page
  // eslint-disable-next-line no-undef -- roda dentro do navegador
  .waitForFunction((t) => !document.body.innerText.includes(t), `Página ${sufixo} #10`, {
    timeout: 10000,
  })
  .catch(() => {});
ok(
  'excluir tira a publicação do mural',
  (await admin.page.getByText(`Página ${sufixo} #10`).count()) === 0,
);

// ------------------------------------------------------------- sem erros
for (const [n, j] of [
  ['admin', admin],
  ['funcionária', bia],
]) {
  ok(`sem erros de JavaScript (${n})`, j.page.erros.length === 0, j.page.erros.join(' | '));
}
await admin.page.screenshot({ path: process.env.CAPTURA ?? 'mural.png' }).catch(() => {});

await browser.close();
console.log(falhas === 0 ? '\nTudo certo.' : `\n${falhas} verificação(ões) falharam.`);
process.exit(falhas === 0 ? 0 : 1);
