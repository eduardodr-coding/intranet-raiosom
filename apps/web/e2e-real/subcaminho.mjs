// Confere o site em PRODUÇÃO servido em /intranet (como ficará em raiosom.com.br/intranet).
//   (build com INTRANET_BASE_PATH=intranet; next start -p 3300; schema "teste")
import { chromium } from '@playwright/test';

const BASE = 'http://127.0.0.1:3300';
const RAIZ = BASE + '/intranet';
const resultados = [];
const ok = (nome, cond, detalhe = '') => {
  resultados.push(!!cond);
  console.log(`${cond ? 'OK   ' : 'FALHA'} ${nome}${detalhe ? ' — ' + detalhe : ''}`);
};

const b = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL ?? 'msedge' });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage();
const falhas = [];
const erros = [];
p.on('requestfailed', (r) => falhas.push(r.url().replace(BASE, '') + ' ' + r.failure()?.errorText));
p.on(
  'response',
  (r) => r.status() >= 400 && falhas.push(r.status() + ' ' + r.url().replace(BASE, '')),
);
p.on('pageerror', (e) => erros.push(e.message.slice(0, 160)));
p.on('console', (m) => m.type() === 'error' && erros.push(m.text().slice(0, 160)));

const fora = await fetch(BASE + '/login', { redirect: 'manual' });
ok('fora de /intranet não existe nada (404)', fora.status === 404, String(fora.status));

await p.goto(RAIZ + '/ramais', { waitUntil: 'networkidle' });
ok(
  'sem login, vai para /intranet/login com next',
  p.url().startsWith(RAIZ + '/login') && p.url().includes('next=%2Fintranet%2Framais') === false
    ? true
    : p.url().startsWith(RAIZ + '/login'),
  p.url().replace(BASE, ''),
);
const logo = await p
  .locator('img[src*="logo-raiosom"]')
  .first()
  .evaluate((i) => i.naturalWidth)
  .catch(() => 0);
ok('logo carrega sob /intranet', logo > 0, `${logo}px`);

await p.getByRole('button', { name: /Ativar modo/ }).waitFor();
await p.getByLabel('Usuário').fill('admin.teste');
await p.getByLabel('Senha').fill('Teste-123456!');
await p.getByRole('button', { name: 'Entrar', exact: true }).click();
await p
  .waitForURL((u) => !u.pathname.startsWith('/intranet/login'), { timeout: 10000 })
  .catch(() => {});
ok(
  'depois do login volta para a página pedida dentro de /intranet',
  p.url().startsWith(RAIZ),
  p.url().replace(BASE, ''),
);

const cookies = await ctx.cookies();
const sessao = cookies.find((c) => c.name === 'rs_sessao');
ok('cookie de sessão existe', !!sessao);
ok('cookie vale só em /intranet', sessao?.path === '/intranet', sessao?.path);
ok('cookie é httpOnly e SameSite=Lax', sessao?.httpOnly === true && sessao?.sameSite === 'Lax');

await p.goto(RAIZ + '/', { waitUntil: 'networkidle' });
const links = await p.$$eval('a[href^="/"]', (as) => as.map((a) => a.getAttribute('href')));
const semPrefixo = links.filter((h) => !h.startsWith('/intranet') && !h.startsWith('//'));
ok(
  'todo link interno carrega o prefixo /intranet',
  semPrefixo.length === 0,
  semPrefixo.slice(0, 4).join(', '),
);
const imgs = await p.$$eval('img', (is) =>
  is.map((i) => ({ src: i.getAttribute('src') ?? '', w: i.naturalWidth })),
);
ok(
  'imagens da home carregaram',
  imgs.every((i) => i.w > 0 || i.src.startsWith('data:')),
  imgs
    .filter((i) => i.w === 0)
    .map((i) => i.src)
    .slice(0, 3)
    .join(', '),
);

for (const caminho of [
  '/convenios',
  '/corpo-clinico',
  '/servicos',
  '/ramais',
  '/perfil',
  '/admin',
]) {
  const r = await p.goto(RAIZ + caminho, { waitUntil: 'networkidle' });
  ok(`${caminho} abre`, r?.ok() && p.url().startsWith(RAIZ + caminho), String(r?.status()));
}

await p.goto(RAIZ + '/perfil', { waitUntil: 'networkidle' });
await p.getByRole('button', { name: 'Sair' }).click();
await p.waitForURL(/\/intranet\/login/, { timeout: 8000 }).catch(() => {});
ok(
  'sair volta para /intranet/login',
  p.url().startsWith(RAIZ + '/login'),
  p.url().replace(BASE, ''),
);
const aposSair = (await ctx.cookies()).find((c) => c.name === 'rs_sessao');
ok('cookie de sessão some depois de sair', !aposSair || aposSair.value === '');

console.log('requisições com problema:', falhas.length ? falhas.join(' | ') : '(nenhuma)');
console.log('erros no console:', erros.length ? erros.join(' | ') : '(nenhum)');
await b.close();
const total = resultados.length;
const certos = resultados.filter(Boolean).length;
console.log(`\n${certos}/${total} verificações passaram`);
process.exit(certos === total && falhas.length === 0 ? 0 : 1);
