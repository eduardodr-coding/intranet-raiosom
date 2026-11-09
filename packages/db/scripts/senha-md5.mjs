// Regrava a senha do usuário do banco no formato md5. A hospedagem usa PHP 8.0.10, cuja biblioteca do
// PostgreSQL não entende SCRAM-SHA-256 ("authentication method 10 not supported"). Quando a senha é
// trocada no painel do provedor ela fica em SCRAM e o PHP deixa de conectar.
//
//   $env:DB_SENHA = 'a senha ATUAL do banco'      (a mesma que o config.php do servidor tem)
//   node packages/db/scripts/senha-md5.mjs
//
// A senha não muda: só o formato em que o banco a guarda. Se quiser trocar de senha ao mesmo tempo,
// defina também $env:DB_SENHA_NOVA (e depois ponha a nova no config.php do servidor).
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const pg = require(require.resolve('pg', { paths: [require.resolve('@prisma/adapter-pg')] }));

function lerEnv() {
  try {
    const linha = readFileSync(new URL('../../../.env', import.meta.url), 'utf8')
      .split(/\r?\n/)
      .find((l) => l.startsWith('DATABASE_URL='));
    return linha ? new URL(linha.slice('DATABASE_URL='.length).replace(/^['"]|['"]$/g, '')) : null;
  } catch {
    return null;
  }
}

const alvo = lerEnv();
const host = process.env.DB_HOST ?? alvo?.hostname ?? 'intranet_rs.postgresql.dbaas.com.br';
const banco = process.env.DB_NAME ?? alvo?.pathname.slice(1) ?? 'intranet_rs';
const usuario = process.env.DB_USER ?? (alvo ? decodeURIComponent(alvo.username) : 'intranet_rs');
const senha = process.env.DB_SENHA;
if (!senha) {
  console.error("Defina antes: $env:DB_SENHA = 'a senha do banco'");
  process.exit(1);
}
const nova = process.env.DB_SENHA_NOVA ?? senha;

const cliente = new pg.Client({
  host,
  port: Number(process.env.DB_PORT ?? 5432),
  database: banco,
  user: usuario,
  password: senha,
  ssl: process.env.DB_SSL === '0' ? false : { rejectUnauthorized: false },
});
try {
  await cliente.connect();
  await cliente.query("SET password_encryption = 'md5'");
  await cliente.query(
    `ALTER ROLE ${cliente.escapeIdentifier(usuario)} WITH PASSWORD ${cliente.escapeLiteral(nova)}`,
  );
  const { rows } = await cliente.query(
    'SELECT left(rolpassword, 3) AS formato FROM pg_authid WHERE rolname = $1',
    [usuario],
  ).catch(() => ({ rows: [] }));
  console.log(
    rows[0]
      ? `Pronto. Formato guardado: ${rows[0].formato === 'md5' ? 'md5 (o PHP entende)' : rows[0].formato}`
      : 'Pronto. Senha regravada em md5. Teste a página de diagnóstico.',
  );
} catch (e) {
  console.error(`Não deu certo: ${e.message}`);
  process.exitCode = 1;
} finally {
  await cliente.end().catch(() => {});
}
