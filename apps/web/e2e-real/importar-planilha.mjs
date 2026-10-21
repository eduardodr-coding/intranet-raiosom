// Importação de usuários por planilha .xlsx/.csv e troca de senha obrigatória, com o BANCO DE VERDADE
// no schema isolado "teste" (porta 3200).
//   node apps/web/e2e-real/importar-planilha.mjs
import { deflateRawSync } from 'node:zlib';
import { chromium } from '@playwright/test';

const BASE = 'http://localhost:3200';
const SENHA = 'Teste-123456!';
const sufixo = Date.now().toString(36).slice(-5);

/** Zip mínimo (um arquivo .xlsx é um zip), gerado aqui sem biblioteca. */
function zip(arquivos) {
  const tab = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (b) => {
    let c = 0xffffffff;
    for (const x of b) c = tab[(c ^ x) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const locais = [];
  const centrais = [];
  let pos = 0;
  for (const [nome, texto] of Object.entries(arquivos)) {
    const n = Buffer.from(nome);
    const bruto = Buffer.from(texto);
    const dados = deflateRawSync(bruto);
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0);
    h.writeUInt16LE(20, 4);
    h.writeUInt16LE(8, 8);
    h.writeUInt32LE(crc(bruto), 14);
    h.writeUInt32LE(dados.length, 18);
    h.writeUInt32LE(bruto.length, 22);
    h.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0);
    c.writeUInt16LE(20, 4);
    c.writeUInt16LE(20, 6);
    c.writeUInt16LE(8, 10);
    c.writeUInt32LE(crc(bruto), 16);
    c.writeUInt32LE(dados.length, 20);
    c.writeUInt32LE(bruto.length, 24);
    c.writeUInt16LE(n.length, 28);
    c.writeUInt32LE(pos, 42);
    locais.push(h, n, dados);
    centrais.push(c, n);
    pos += 30 + n.length + dados.length;
  }
  const cd = Buffer.concat(centrais);
  const fim = Buffer.alloc(22);
  fim.writeUInt32LE(0x06054b50, 0);
  fim.writeUInt16LE(Object.keys(arquivos).length, 8);
  fim.writeUInt16LE(Object.keys(arquivos).length, 10);
  fim.writeUInt32LE(cd.length, 12);
  fim.writeUInt32LE(pos, 16);
  return Buffer.concat([...locais, cd, fim]);
}

const celula = (ref, t) => `<c r="${ref}" t="inlineStr"><is><t>${t}</t></is></c>`;
function xlsx(linhas) {
  const dados = linhas
    .map(
      (l, i) =>
        `<row r="${i + 1}">${l.map((t, j) => celula(String.fromCharCode(65 + j) + (i + 1), t)).join('')}</row>`,
    )
    .join('');
  return zip({
    '[Content_Types].xml':
      '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    '_rels/.rels':
      '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml':
      '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Equipe" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':
      '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/worksheets/sheet1.xml': `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${dados}</sheetData></worksheet>`,
  });
}

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL ?? 'msedge' });
const resultados = [];
const ok = (nome, cond, detalhe = '') => {
  resultados.push(!!cond);
  console.log(`${cond ? 'OK   ' : 'FALHA'} ${nome}${detalhe ? ' — ' + detalhe : ''}`);
};
const url = (p) => p.url().replace(BASE, '');

async function entrar(page, usuario, senha) {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /Ativar modo/ }).waitFor();
  await page.getByLabel('Usuário').fill(usuario);
  await page.getByLabel('Senha').fill(senha);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 10000 });
  await page.waitForLoadState('networkidle');
}

const nomeA = `Importada${sufixo} Alfa`;
const nomeB = `Importado${sufixo} Beta`;
const userA = `importada${sufixo}.alfa`;
const userB = `importado${sufixo}.beta`;

const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  acceptDownloads: true,
});
const page = await ctx.newPage();
const erros = [];
page.on('pageerror', (e) => erros.push(e.message.slice(0, 160)));
await entrar(page, 'admin.teste', SENHA);

// o botão existe na tela de usuários e leva à página
await page.goto(BASE + '/admin/usuarios', { waitUntil: 'networkidle' });
await page.getByRole('link', { name: /Importar planilha/ }).click();
await page.waitForURL('**/admin/usuarios/importar');
ok('botão "Importar planilha" abre a página de importação', url(page).endsWith('/importar'));

const campo = page.locator('#arquivo-planilha');

// 1) planilha com erro: nada é criado
await campo.setInputFiles({
  name: 'com-erro.xlsx',
  mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  buffer: xlsx([
    ['Nome', 'Perfil', 'Setor'],
    [nomeA, 'Chefe', 'Recursos Humanos'],
  ]),
});
await page.getByRole('button', { name: 'Conferir planilha' }).click();
await page.getByText(/com problema/).waitFor();
ok(
  'planilha com perfil inválido mostra o problema por linha',
  /Linha 2/.test((await page.locator('main').textContent()) ?? ''),
);
ok(
  'não oferece criar enquanto houver erro',
  (await page.getByRole('button', { name: /^Criar \d+/ }).count()) === 0,
);

// 2) planilha boa em .xlsx: conferir, criar, baixar credenciais
await campo.setInputFiles({
  name: 'equipe.xlsx',
  mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  buffer: xlsx([
    ['Nome', 'Usuário', 'Perfil', 'Setor', 'Cargo'],
    [nomeA, userA, 'Supervisor', 'Recursos Humanos', 'Coordenação'],
    [nomeB, userB, '', '', ''],
  ]),
});
await page.getByRole('button', { name: 'Conferir planilha' }).click();
const criarBtn = page.getByRole('button', { name: 'Criar 2 conta(s)' });
await criarBtn.waitFor();
ok(
  'planilha .xlsx boa lista as 2 contas para criar',
  (await page.locator('tbody tr').count()) === 2,
);
const [download] = await Promise.all([page.waitForEvent('download'), criarBtn.click()]);
const csv =
  (await (await import('node:fs/promises')).readFile(await download.path(), 'utf8')) ?? '';
const senhaA = csv
  .split(/\r?\n/)
  .find((l) => l.startsWith(userA + ';'))
  ?.split(';')[3];
const senhaB = csv
  .split(/\r?\n/)
  .find((l) => l.startsWith(userB + ';'))
  ?.split(';')[3];
ok(
  'baixou o arquivo com as senhas temporárias',
  !!senhaA && !!senhaB,
  download.suggestedFilename(),
);
await page.getByText('Contas criadas').waitFor();

// 3) repetir a mesma planilha: ninguém novo
await page.reload({ waitUntil: 'networkidle' });
await page.locator('#arquivo-planilha').setInputFiles({
  name: 'equipe.xlsx',
  mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  buffer: xlsx([
    ['Nome', 'Usuário'],
    [nomeA, userA],
  ]),
});
await page.getByRole('button', { name: 'Conferir planilha' }).click();
await page.getByText(/1 já existem/).waitFor();
ok(
  'quem já existe é pulado',
  (await page.getByRole('button', { name: /^Criar \d+/ }).count()) === 0,
);

// 4) arquivo de tipo errado
await page.locator('#arquivo-planilha').setInputFiles({
  name: 'foto.png',
  mimeType: 'image/png',
  buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47]),
});
await page.getByRole('button', { name: 'Conferir planilha' }).click();
await page.getByText('Envie um arquivo .xlsx ou .csv.').first().waitFor();
ok('arquivo que não é planilha é recusado', true);

// 5) primeiro acesso: senha temporária obriga a trocar
const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const p2 = await ctx2.newPage();
await entrar(p2, userA, senhaA);
ok('primeiro login cai em /trocar-senha', url(p2).startsWith('/trocar-senha'), url(p2));
for (const alvo of ['/', '/ramais', '/admin/usuarios']) {
  await p2.goto(BASE + alvo, { waitUntil: 'networkidle' });
  ok(
    `antes de trocar a senha, ${alvo} volta para /trocar-senha`,
    url(p2).startsWith('/trocar-senha'),
    url(p2),
  );
}
const novaSenha = 'Minha-Senha-Nova-77';
await p2.getByLabel('Senha atual', { exact: false }).fill(senhaA);
await p2.getByLabel(/^Nova senha/).fill(novaSenha);
await p2.getByLabel(/Confirm/).fill(novaSenha);
await p2.getByRole('button', { name: /Trocar|Salvar|Continuar/ }).click();
await p2.waitForURL((u) => !u.pathname.startsWith('/trocar-senha'), { timeout: 10000 });
ok('depois de trocar a senha o acesso é liberado', !url(p2).startsWith('/trocar-senha'), url(p2));
await ctx2.close();

// 6) quem não é admin não acessa a importação
const ctx3 = await browser.newContext();
const p3 = await ctx3.newPage();
await entrar(p3, 'funcionario.teste', SENHA);
await p3.goto(BASE + '/admin/usuarios/importar', { waitUntil: 'networkidle' });
ok(
  'funcionário não abre a página de importação',
  !url(p3).endsWith('/admin/usuarios/importar'),
  url(p3),
);
await ctx3.close();

ok('sem erros de JavaScript na importação', erros.length === 0, erros.join(' | '));

// limpeza: desliga as contas de teste não é possível apagar; remove pelo banco no script de limpeza
await ctx.close();
await browser.close();
const certos = resultados.filter(Boolean).length;
console.log(`\n${certos}/${resultados.length} verificações passaram`);
process.exit(certos === resultados.length ? 0 : 1);
