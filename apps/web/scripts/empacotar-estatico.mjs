// Monta o pacote da intranet para hospedagem SEM Node (Locaweb compartilhada, só PHP).
//
//   pnpm --filter @intranet/web empacotar
//
// Gera apps/web/hospedagem/:
//   intranet/          -> conteúdo de public_html/intranet (páginas prontas + api/ em PHP)
//   intranet-dados/    -> pasta AO LADO de public_html (fora do site): config.php e arquivos/
//   intranet-hospedagem.zip  -> as duas pastas num arquivo só, para subir de uma vez
//
// Nada de senha vai no pacote: o config.php de verdade é criado no servidor a partir do
// config.exemplo.php.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateRawSync } from 'node:zlib';

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..');
const SAIDA = join(WEB, 'hospedagem');
const BASE = (process.env.INTRANET_BASE_PATH ?? 'intranet').replace(/^\/+|\/+$/g, '');
const pularBuild = process.argv.includes('--sem-build');

// 1) Páginas prontas ---------------------------------------------------------------------------
if (!pularBuild) {
  console.log('Gerando as páginas (next build no modo estático)...');
  rmSync(join(WEB, 'out'), { recursive: true, force: true });
  execFileSync(process.execPath, [join(WEB, 'node_modules/next/dist/bin/next'), 'build'], {
    cwd: WEB,
    stdio: 'inherit',
    env: {
      ...process.env,
      INTRANET_ESTATICO: '1',
      INTRANET_BASE_PATH: BASE,
      NODE_ENV: 'production',
      NEXT_TELEMETRY_DISABLED: '1',
    },
  });
}
if (!existsSync(join(WEB, 'out', 'index.html'))) {
  console.error('Falta apps/web/out: rode sem --sem-build.');
  process.exit(1);
}

rmSync(SAIDA, { recursive: true, force: true });
const SITE = join(SAIDA, 'intranet');
const DADOS = join(SAIDA, 'intranet-dados');
cpSync(join(WEB, 'out'), SITE, { recursive: true });
cpSync(join(WEB, 'php', 'api'), join(SITE, 'api'), { recursive: true });
mkdirSync(join(DADOS, 'arquivos'), { recursive: true });

// 2) Regras de @intranet/shared que o PHP usa (permissões e listas fixas) ---------------------
const shared = await import('@intranet/shared');
const compartilhado = {
  permissoes: Object.fromEntries(
    Object.entries(shared.PERMISSIONS).map(([role, acoes]) => [role, [...acoes]]),
  ),
  roles: [...shared.ROLES],
  unidades: [...shared.UNIDADES],
  convenioStatus: [...shared.CONVENIO_STATUS],
  diasSemana: [...shared.DIAS_SEMANA],
  linkChaves: [...shared.EXTERNAL_LINK_KEYS],
  auditAcoes: [...shared.AUDIT_ACOES],
  limites: { ...shared.LIMITS },
};
writeFileSync(
  join(SITE, 'api', '_lib', 'compartilhado.json'),
  JSON.stringify(compartilhado, null, 2),
);

// 3) CSP por página: só os scripts do próprio site e os inline desta página (por hash) --------
function arquivos(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? arquivos(p) : [p];
  });
}
// O Next grava os dados de navegação de cada trecho da página em pastas
// ("admin/__next.!X/admin/__PAGE__.txt"), mas o navegador pede o nome com pontos
// ("admin/__next.!X.admin.__PAGE__.txt"). Sem isto cada clique vira um recarregamento inteiro.
for (const arq of arquivos(SITE).filter((p) => p.endsWith('.txt'))) {
  const partes = relative(SITE, arq).split(sep);
  const i = partes.findIndex((p) => p.startsWith('__next.'));
  if (i < 0 || i === partes.length - 1) continue;
  const plano = join(SITE, ...partes.slice(0, i), partes.slice(i).join('.'));
  if (!existsSync(plano)) cpSync(arq, plano);
}

let paginas = 0;
for (const html of arquivos(SITE).filter((p) => p.endsWith('.html'))) {
  let texto = readFileSync(html, 'utf8');
  const hashes = new Set();
  for (const m of texto.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
    hashes.add(`'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
  }
  const csp = [
    "default-src 'self'",
    `script-src 'self' ${[...hashes].join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "worker-src 'self' blob:",
  ].join('; ');
  texto = texto.replace(
    /<head>/,
    `<head><meta http-equiv="Content-Security-Policy" content="${csp}">`,
  );
  writeFileSync(html, texto);
  paginas++;
}

// 4) .htaccess --------------------------------------------------------------------------------
const negarTudo = `# Nada aqui é acessível pelo navegador: só o api/index.php inclui estes arquivos.
<IfModule mod_authz_core.c>
  Require all denied
</IfModule>
<IfModule !mod_authz_core.c>
  Order allow,deny
  Deny from all
</IfModule>
`;
writeFileSync(join(SITE, 'api', '_lib', '.htaccess'), negarTudo);
writeFileSync(join(DADOS, '.htaccess'), negarTudo);

writeFileSync(
  join(SITE, '.htaccess'),
  `# Intranet Raio Som (páginas prontas + API em PHP). Gerado por scripts/empacotar-estatico.mjs.
Options -Indexes
DirectoryIndex index.html index.php
ErrorDocument 404 /${BASE}/404.html

<IfModule mod_headers.c>
  Header always set X-Content-Type-Options "nosniff"
  Header always set X-Frame-Options "DENY"
  Header always set Referrer-Policy "same-origin"
  Header always set X-Robots-Tag "noindex, nofollow, noarchive"
  Header always set Cross-Origin-Opener-Policy "same-origin"
  Header always set Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
  Header always set Content-Security-Policy "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'"
  # Depois de confirmar que o HTTPS funciona, tire o # da linha abaixo (o navegador passa a exigir HTTPS).
  # Header always set Strict-Transport-Security "max-age=86400"
</IfModule>

# Arquivos ocultos (.htaccess, .env...) nunca saem.
<FilesMatch "^\\.">
  <IfModule mod_authz_core.c>
    Require all denied
  </IfModule>
</FilesMatch>

<IfModule mod_rewrite.c>
  RewriteEngine On
  # Sempre HTTPS (a sessão só funciona com HTTPS).
  RewriteCond %{HTTPS} off
  RewriteCond %{HTTP:X-Forwarded-Proto} !https
  RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [R=301,L]
</IfModule>

<IfModule mod_expires.c>
  ExpiresActive On
  # Arquivos com nome versionado: podem ficar em cache por 1 ano.
  <If "%{REQUEST_URI} =~ m#/_next/static/#">
    ExpiresDefault "access plus 1 year"
  </If>
  ExpiresByType text/html "access plus 0 seconds"
</IfModule>
`,
);

// 5) Modelo da configuração (sem senha) -------------------------------------------------------
writeFileSync(
  join(DADOS, 'config.exemplo.php'),
  `<?php
// Configuração da intranet. Copie este arquivo para config.php NESTA MESMA PASTA
// (intranet-dados, ao lado de public_html, fora do site) e preencha a senha do banco.
// Nunca coloque este arquivo dentro de public_html.
return [
    'db' => [
        'dsn' => 'pgsql:host=intranet_rs.postgresql.dbaas.com.br;port=5432;dbname=intranet_rs;sslmode=require',
        'usuario' => 'intranet_rs',
        'senha' => 'COLOQUE_A_SENHA_DO_BANCO_AQUI',
    ],
    // Subcaminho do site (raiosom.com.br/${BASE}).
    'base' => '/${BASE}',
    // true = o cookie de sessão só anda por HTTPS (deixe true em produção).
    'https' => true,
    // Sai sozinho depois de N minutos sem uso; no máximo N horas por sessão.
    'sessao_ociosa_min' => 30,
    'sessao_max_horas' => 12,
    // Pasta das fotos e logos enviadas (padrão: intranet-dados/arquivos).
    // 'storage' => __DIR__ . '/arquivos',
];
`,
);

// 6) Zip com as duas pastas -------------------------------------------------------------------
const tabela = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (b) => {
  let c = 0xffffffff;
  for (const x of b) c = tabela[(c ^ x) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const locais = [];
const centrais = [];
let pos = 0;
let total = 0;
for (const arq of arquivos(SAIDA)) {
  const nome = Buffer.from(relative(SAIDA, arq).split(sep).join('/'));
  const bruto = readFileSync(arq);
  const dados = deflateRawSync(bruto, { level: 9 });
  const crc = crc32(bruto);
  const h = Buffer.alloc(30);
  h.writeUInt32LE(0x04034b50, 0);
  h.writeUInt16LE(20, 4);
  h.writeUInt16LE(0x0800, 6); // nomes em UTF-8
  h.writeUInt16LE(8, 8);
  h.writeUInt32LE(crc, 14);
  h.writeUInt32LE(dados.length, 18);
  h.writeUInt32LE(bruto.length, 22);
  h.writeUInt16LE(nome.length, 26);
  const c = Buffer.alloc(46);
  c.writeUInt32LE(0x02014b50, 0);
  c.writeUInt16LE(20, 4);
  c.writeUInt16LE(20, 6);
  c.writeUInt16LE(0x0800, 8);
  c.writeUInt16LE(8, 10);
  c.writeUInt32LE(crc, 16);
  c.writeUInt32LE(dados.length, 20);
  c.writeUInt32LE(bruto.length, 24);
  c.writeUInt16LE(nome.length, 28);
  c.writeUInt32LE(pos, 42);
  locais.push(h, nome, dados);
  centrais.push(c, nome);
  pos += 30 + nome.length + dados.length;
  total++;
}
const diretorio = Buffer.concat(centrais);
const fim = Buffer.alloc(22);
fim.writeUInt32LE(0x06054b50, 0);
fim.writeUInt16LE(total, 8);
fim.writeUInt16LE(total, 10);
fim.writeUInt32LE(diretorio.length, 12);
fim.writeUInt32LE(pos, 16);
const zip = join(SAIDA, 'intranet-hospedagem.zip');
writeFileSync(zip, Buffer.concat([...locais, diretorio, fim]));

console.log(`
Pronto: ${relative(process.cwd(), SAIDA)}
  intranet/        ${paginas} páginas + api/   -> suba para public_html/${BASE}/
  intranet-dados/  config.exemplo.php          -> suba para a pasta AO LADO de public_html
  intranet-hospedagem.zip (${total} arquivos, ${(statSync(zip).size / 1024 / 1024).toFixed(1)} MB)
`);
