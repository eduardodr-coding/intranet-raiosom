// Regrava a senha do usuário do banco no formato MD5, que o PHP de hospedagens antigas entende.
//
// Sintoma que esta correção resolve: o PHP da hospedagem dá
//   "SQLSTATE[08006] authentication method 10 not supported"
// (o banco guarda a senha em SCRAM-SHA-256 e a biblioteca de conexão do PHP é velha demais).
//
//   node packages/db/scripts/senha-banco-md5.mjs
//
// Pede a senha do banco no terminal (não aparece na tela nem fica gravada em arquivo) e usa a MESMA
// senha: ela continua igual, só muda a forma como o banco a guarda. O endereço, o banco e o usuário
// vêm do DATABASE_URL do .env (sem a senha). Para trocar por uma senha nova, digite a nova no
// segundo pedido.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';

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

/** Pergunta sem mostrar o que a pessoa digita. */
function perguntarSenha(texto) {
  return new Promise((resolve) => {
    let mudo = false;
    const saida = new Writable({
      write(chunk, _enc, cb) {
        if (!mudo) process.stdout.write(chunk);
        cb();
      },
    });
    const rl = createInterface({ input: process.stdin, output: saida, terminal: true });
    process.stdout.write(texto);
    mudo = true;
    rl.question('', (r) => {
      rl.close();
      process.stdout.write('\n');
      resolve(r);
    });
  });
}

const alvo = lerEnv();
const host = process.env.DB_HOST ?? alvo?.hostname ?? 'intranet_rs.postgresql.dbaas.com.br';
const banco = process.env.DB_NAME ?? alvo?.pathname.slice(1) ?? 'intranet_rs';
const usuario = process.env.DB_USER ?? (alvo ? decodeURIComponent(alvo.username) : 'intranet_rs');
console.log(`Banco: ${usuario}@${host}/${banco}`);

const atual = process.env.DB_SENHA_ATUAL ?? (await perguntarSenha('Senha ATUAL do banco: '));
let nova =
  process.env.DB_SENHA_NOVA ?? (await perguntarSenha('Senha que deve valer (Enter = a mesma): '));
if (!nova) nova = atual;

// O certificado do provedor está vencido (ver docs/IMPLANTACAO.md): conecta criptografado, sem verificá-lo.
const cliente = new pg.Client({
  host,
  port: Number(process.env.DB_PORT ?? 5432),
  database: banco,
  user: usuario,
  password: atual,
  ssl: process.env.DB_SSL === '0' ? false : { rejectUnauthorized: false },
});
try {
  await cliente.connect();
  await cliente.query("SET password_encryption = 'md5'");
  await cliente.query(
    `ALTER ROLE ${cliente.escapeIdentifier(usuario)} PASSWORD ${cliente.escapeLiteral(nova)}`,
  );
  console.log('\nPronto: a senha foi regravada no formato MD5.');
  console.log('Agora abra de novo o diagnostico.php no servidor: o teste do banco deve conectar.');
  if (nova !== atual)
    console.log('ATENÇÃO: a senha mudou. Atualize o config.php no servidor com a nova.');
} catch (e) {
  console.error('\nNão deu certo: ' + e.message);
  if (/password authentication failed/i.test(e.message)) {
    console.error('A senha atual está errada. Confira no painel da Locaweb.');
  } else if (/permission denied|must be superuser|no permission/i.test(e.message)) {
    console.error(
      'O usuário não tem permissão de trocar a própria senha. Troque a senha pelo painel da Locaweb\n' +
        '(Banco de dados PostgreSQL > alterar senha) e me avise.',
    );
  }
  process.exitCode = 1;
} finally {
  await cliente.end().catch(() => {});
}
