// Imagens e ciclo de vida de usuários, com o BANCO DE VERDADE no schema isolado "teste" (porta 3200).
//   node apps/web/e2e-real/imagens-e-usuarios.mjs
import { deflateSync } from 'node:zlib';
import { chromium } from '@playwright/test';

const BASE = 'http://localhost:3200';
const SENHA = 'Teste-123456!';

/** PNG de verdade (cor sólida) gerado aqui, sem arquivo externo. */
function png(largura, altura, [r, g, b]) {
  const crcTab = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf) => {
    let c = 0xffffffff;
    for (const x of buf) c = crcTab[(c ^ x) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const bloco = (tipo, dados) => {
    const t = Buffer.from(tipo);
    const len = Buffer.alloc(4);
    len.writeUInt32BE(dados.length);
    const cs = Buffer.alloc(4);
    cs.writeUInt32BE(crc(Buffer.concat([t, dados])));
    return Buffer.concat([len, t, dados, cs]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(largura, 0);
  ihdr.writeUInt32BE(altura, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const linha = Buffer.concat([
    Buffer.from([0]),
    Buffer.from(Array.from({ length: largura }, () => [r, g, b]).flat()),
  ]);
  const bruto = Buffer.concat(Array.from({ length: altura }, () => linha));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco('IHDR', ihdr),
    bloco('IDAT', deflateSync(bruto)),
    bloco('IEND', Buffer.alloc(0)),
  ]);
}

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL ?? 'msedge' });
const resultados = [];
const ok = (nome, cond, detalhe = '') => {
  resultados.push(!!cond);
  console.log(`${cond ? 'OK   ' : 'FALHA'} ${nome}${detalhe ? ' — ' + detalhe : ''}`);
};
const url = (p) => p.url().replace(BASE, '');

async function sessao(usuario, senha = SENHA) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.erros = [];
  page.on('pageerror', (e) => page.erros.push(e.message.slice(0, 160)));
  await page.goto(BASE + '/login', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /Ativar modo/ }).waitFor();
  await page.getByLabel('Usuário').fill(usuario);
  await page.getByLabel('Senha').fill(senha);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await Promise.race([
    page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 8000 }),
    page.locator('form p[role="alert"]').first().waitFor({ timeout: 8000 }),
  ]).catch(() => {});
  await page.waitForLoadState('networkidle');
  return { ctx, page };
}
const larguraNatural = (img) => img.evaluate((i) => i.naturalWidth).catch(() => 0);

// ------------------------------------------------------------- imagens
{
  const { ctx, page } = await sessao('admin.teste');

  // Foto de perfil
  await page.goto(BASE + '/perfil', { waitUntil: 'networkidle' });
  await page.locator('input[type=file]').setInputFiles({
    name: 'foto.png',
    mimeType: 'image/png',
    buffer: png(600, 400, [200, 40, 40]),
  });
  await page.waitForSelector('img[src*="/arquivos/avatar/"]', { timeout: 15000 }).catch(() => {});
  const av = page.locator('img[src*="/arquivos/avatar/"]').first();
  const srcPerfil = (await av.count()) > 0 ? await av.getAttribute('src') : null;
  const resp = srcPerfil ? await ctx.request.get(BASE + srcPerfil) : null;
  ok(
    'foto de perfil enviada aparece e o arquivo é uma imagem (webp)',
    !!resp && resp.status() === 200 && (resp.headers()['content-type'] ?? '') === 'image/webp',
    `${resp?.status()} ${resp?.headers()['content-type']} ${resp ? (await resp.body()).length : 0} bytes`,
  );
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  ok(
    '...e no cabeçalho/menu de qualquer página',
    (await page.locator('img[src*="/arquivos/avatar/"]').count()) > 0,
  );
  const srcAvatar = await page.locator('img[src*="/arquivos/avatar/"]').first().getAttribute('src');

  // O arquivo só abre logado
  const anonimo = await fetch(
    BASE + (srcAvatar ?? '/arquivos/avatar/00000000-0000-4000-8000-000000000000'),
    { redirect: 'manual' },
  );
  const tipoAnonimo = anonimo.headers.get('content-type') ?? '';
  ok(
    'arquivo enviado NÃO abre sem login (vai para o login, nunca devolve a imagem)',
    !tipoAnonimo.startsWith('image/') && [307, 401].includes(anonimo.status),
    `${anonimo.status} ${tipoAnonimo}`,
  );
  const traversal = await ctx.request.get(BASE + '/arquivos/avatar/..%2F..%2F.env');
  ok(
    'tentativa de sair da pasta (../) não devolve arquivo',
    traversal.status() === 404,
    String(traversal.status()),
  );
  const tipoRuim = await ctx.request.get(
    BASE + '/arquivos/qualquer/00000000-0000-4000-8000-000000000000',
  );
  ok('tipo de arquivo desconhecido responde 404', tipoRuim.status() === 404);

  // Remover foto
  await page.goto(BASE + '/perfil', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Remover foto' }).click();
  await page.waitForTimeout(2500);
  await page.reload({ waitUntil: 'networkidle' });
  ok(
    'remover foto volta às iniciais',
    (await page.locator('main img[src*="/arquivos/avatar/"]').count()) === 0,
  );

  // Convênio com logo
  await page.goto(BASE + '/admin/convenios?novo=1', { waitUntil: 'networkidle' });
  let form = page.getByRole('dialog', { name: 'Cadastrar convênio' });
  await form.getByLabel('Nome').fill('Convênio Com Logo');
  await form.getByLabel('Exames cobertos').fill('Raio-X');
  await form.getByLabel('Regra de autorização').fill('Livre');
  await form.locator('input[type=file]').setInputFiles({
    name: 'logo.png',
    mimeType: 'image/png',
    buffer: png(800, 300, [20, 60, 160]),
  });
  await page.waitForTimeout(1200);
  await form.getByRole('button', { name: 'Salvar' }).click();
  await page.waitForTimeout(3000);
  await page.goto(BASE + '/convenios', { waitUntil: 'networkidle' });
  const logo = page.locator('img[src*="/arquivos/convenio/"]').first();
  ok(
    'logo do convênio aparece na página e carrega',
    (await logo.count()) > 0 && (await larguraNatural(logo)) > 0,
  );

  // Médico com foto
  await page.goto(BASE + '/admin/corpo-clinico?novo=1', { waitUntil: 'networkidle' });
  form = page.getByRole('dialog', { name: 'Cadastrar médico' });
  await form.getByLabel('Nome').fill('Dr. Com Foto');
  await form.getByLabel('CRM').fill('CRM/RS 11111');
  await form.getByLabel('Especialidade').fill('Cardiologia');
  await form.getByText('Gravataí').click();
  await form.getByText('Ter', { exact: true }).click();
  await form
    .locator('input[type=file]')
    .setInputFiles({ name: 'm.png', mimeType: 'image/png', buffer: png(900, 700, [30, 130, 80]) });
  await page.waitForTimeout(1200);
  await form.getByRole('button', { name: 'Salvar' }).click();
  await page.waitForTimeout(3000);
  await page.goto(BASE + '/corpo-clinico', { waitUntil: 'networkidle' });
  const foto = page.locator('img[src*="/arquivos/medico/"]').first();
  ok(
    'foto do médico aparece em Corpo Clínico e carrega',
    (await foto.count()) > 0 && (await larguraNatural(foto)) > 0,
  );

  // Médico oculto: some da página pública mas continua no painel, com o selo
  await page.goto(BASE + '/admin/corpo-clinico', { waitUntil: 'networkidle' });
  await page
    .getByRole('row', { name: /Dr\. Com Foto/ })
    .getByRole('button', { name: 'Editar' })
    .first()
    .click();
  const edit = page.getByRole('dialog', { name: /Editar/ });
  await edit.getByLabel('Aparece na página Corpo Clínico').uncheck();
  await edit.getByRole('button', { name: 'Salvar' }).click();
  await page.waitForTimeout(3000);
  await page.goto(BASE + '/corpo-clinico', { waitUntil: 'networkidle' });
  ok('médico oculto some da página pública', (await page.getByText('Dr. Com Foto').count()) === 0);
  await page.goto(BASE + '/admin/corpo-clinico', { waitUntil: 'networkidle' });
  ok('...mas continua no painel', (await page.getByText('Dr. Com Foto').count()) > 0);

  // Arquivo que NÃO é imagem: o servidor recusa
  await page.goto(BASE + '/admin/convenios?novo=1', { waitUntil: 'networkidle' });
  form = page.getByRole('dialog', { name: 'Cadastrar convênio' });
  await form.getByLabel('Nome').fill('Convênio Falso');
  await form.getByLabel('Exames cobertos').fill('x');
  await form.getByLabel('Regra de autorização').fill('y');
  await form.locator('input[type=file]').setInputFiles({
    name: 'virus.png',
    mimeType: 'image/png',
    buffer: Buffer.from('MZ\u0090\u0000isto nao e uma imagem de verdade'),
  });
  await page.waitForTimeout(1200);
  await form.getByRole('button', { name: 'Salvar' }).click();
  await page.waitForTimeout(2500);
  await page.goto(BASE + '/convenios', { waitUntil: 'networkidle' });
  ok(
    'arquivo falso com nome .png não vira convênio com logo',
    (await page.getByText('Convênio Falso').count()) === 0 ||
      (await page.locator('li:has-text("Convênio Falso") img[src*="/arquivos/"]').count()) === 0,
  );

  ok('sem erros de JavaScript durante os envios', page.erros.length === 0, page.erros.join(' | '));
  await ctx.close();
}

// ------------------------------------------------------------- ciclo de vida de usuários
{
  // Nome e usuário únicos a cada execução (a auditoria impede apagar quem já fez login).
  const sufixo = String(Date.now()).slice(-6);
  const USUARIO = `ciclo.${sufixo}`;
  const NOME = `Ciclo ${sufixo}`;
  const { ctx, page } = await sessao('admin.teste');
  await page.goto(BASE + '/admin/usuarios', { waitUntil: 'networkidle' });

  // criar
  await page.getByRole('button', { name: /Novo usuário/ }).click();
  const f = page.getByRole('dialog', { name: /Novo usuário|Cadastrar usuário/ });
  await f.getByLabel('Nome completo').fill(NOME);
  await f.getByLabel('Usuário').fill(USUARIO);
  await f.getByRole('button', { name: 'Salvar' }).click();
  await page.waitForTimeout(3000);
  const senha1 = (
    (await page
      .getByRole('dialog', { name: 'Senha temporária gerada' })
      .locator('p.font-mono')
      .textContent()) ?? ''
  ).trim();
  ok(
    'usuário novo recebe senha temporária gerada pelo servidor',
    /^Rs-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}$/.test(senha1),
  );
  await page.getByRole('button', { name: 'Pronto' }).click();

  // a pessoa entra com a senha temporária e é obrigada a trocar
  const nova = await sessao(USUARIO, senha1);
  ok(
    'entra com a senha temporária e cai na troca obrigatória',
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
    .waitForURL((u) => !u.pathname.startsWith('/trocar-senha'), { timeout: 10000 })
    .catch(() => {});
  ok('troca a senha e entra', !url(nova.page).startsWith('/trocar-senha'), url(nova.page));

  // admin reseta a senha: a sessão aberta cai e a senha antiga deixa de valer
  await page.reload({ waitUntil: 'networkidle' });
  const linha = page.getByRole('row', { name: new RegExp(NOME) });
  await linha.getByRole('button', { name: /Ações|Mais/ }).click();
  await page.getByRole('menuitem', { name: 'Resetar senha' }).click();
  await page.getByRole('button', { name: 'Gerar senha temporária' }).click();
  await page.waitForTimeout(3000);
  const senha2 = (
    (await page
      .getByRole('dialog', { name: 'Senha temporária gerada' })
      .locator('p.font-mono')
      .textContent()) ?? ''
  ).trim();
  ok('reset gera outra senha temporária', /^Rs-/.test(senha2) && senha2 !== senha1);
  await page.getByRole('button', { name: 'Pronto' }).click();
  await nova.page.goto(BASE + '/ramais', { waitUntil: 'networkidle' });
  await nova.page.waitForURL(/\/login/, { timeout: 8000 }).catch(() => {});
  ok(
    'reset derruba a sessão que a pessoa tinha aberta',
    url(nova.page).startsWith('/login'),
    url(nova.page),
  );
  await nova.ctx.close();
  const velha = await sessao(USUARIO, 'Minha-Senha-2026');
  ok('a senha antiga deixa de valer', url(velha.page).startsWith('/login'));
  await velha.ctx.close();

  // desligar: não consegue mais entrar
  await page.reload({ waitUntil: 'networkidle' });
  await page
    .getByRole('row', { name: new RegExp(NOME) })
    .getByRole('button', { name: /Ações|Mais/ })
    .click();
  await page.getByRole('menuitem', { name: 'Desligar' }).click();
  await page.getByRole('button', { name: 'Desligar', exact: true }).click();
  await page.waitForTimeout(2500);
  const bloqueado = await sessao(USUARIO, senha2);
  ok('usuário desligado não entra nem com a senha certa', url(bloqueado.page).startsWith('/login'));
  await bloqueado.ctx.close();

  // reativar
  await page.reload({ waitUntil: 'networkidle' });
  await page
    .getByRole('row', { name: new RegExp(NOME) })
    .getByRole('button', { name: /Ações|Mais/ })
    .click();
  await page.getByRole('menuitem', { name: 'Reativar' }).click();
  await page.getByRole('button', { name: 'Reativar', exact: true }).click();
  await page.waitForTimeout(2500);
  const volta = await sessao(USUARIO, senha2);
  ok(
    'usuário reativado volta a entrar (e ainda precisa trocar a senha)',
    url(volta.page).startsWith('/trocar-senha'),
    url(volta.page),
  );
  await volta.ctx.close();

  // proteção: o admin não mexe em si mesmo
  await page.reload({ waitUntil: 'networkidle' });
  const minha = page.getByRole('row', { name: /Administrador Teste/ });
  const botaoMenu = minha.getByRole('button', { name: /Ações|Mais/ });
  if (await botaoMenu.count()) await botaoMenu.click();
  ok(
    'admin não vê "Resetar senha" nem "Desligar" na própria linha',
    (await page.getByRole('menuitem', { name: 'Resetar senha' }).count()) === 0 &&
      (await page.getByRole('menuitem', { name: 'Desligar' }).count()) === 0,
  );
  await page.keyboard.press('Escape');

  // auditoria dos eventos
  await page.goto(BASE + '/admin/auditoria', { waitUntil: 'networkidle' });
  const corpo = (await page.locator('main').textContent()) ?? '';
  ok(
    'auditoria tem reset, desligamento e reativação',
    /Resetou a senha/.test(corpo) && /Desligou/.test(corpo) && /Reativou/.test(corpo),
  );
  ok('auditoria não vaza senha temporária', !corpo.includes(senha1) && !corpo.includes(senha2));
  ok(
    'sem erros de JavaScript no painel de usuários',
    page.erros.length === 0,
    page.erros.join(' | '),
  );
  await ctx.close();
}

await browser.close();
const certos = resultados.filter(Boolean).length;
console.log(`\n${certos}/${resultados.length} verificações passaram`);
process.exit(certos === resultados.length ? 0 : 1);
