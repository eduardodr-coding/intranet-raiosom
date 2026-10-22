// Aplica um arquivo .sql no banco (para atualizar o banco da hospedagem sem precisar do psql).
//
//   node packages/db/scripts/aplicar-sql.mjs "C:\Users\VOCE\Desktop\atualizar-banco.sql"
//
// Pede a senha do banco no terminal (não aparece na tela). Roda o arquivo inteiro de uma vez: se
// qualquer comando falhar, nada fica pela metade. O endereço, o banco e o usuário vêm do
// DATABASE_URL do .env (sem a senha) ou dos padrões da hospedagem.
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

const arquivo = process.argv[2];
if (!arquivo) {
  console.error('Informe o arquivo .sql no final do comando.');
  process.exit(1);
}
let sql;
try {
  sql = readFileSync(arquivo, 'utf8');
} catch {
  console.error(`Não achei o arquivo: ${arquivo}`);
  process.exit(1);
}

const alvo = lerEnv();
const host = process.env.DB_HOST ?? alvo?.hostname ?? 'intranet_rs.postgresql.dbaas.com.br';
const banco = process.env.DB_NAME ?? alvo?.pathname.slice(1) ?? 'intranet_rs';
const usuario = process.env.DB_USER ?? (alvo ? decodeURIComponent(alvo.username) : 'intranet_rs');
console.log(`Banco: ${usuario}@${host}/${banco}`);
const senha = process.env.DB_SENHA ?? (await perguntarSenha('Senha do banco: '));

// O certificado do provedor está vencido (ver docs/IMPLANTACAO.md): conecta criptografado, sem verificá-lo.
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
  await cliente.query(sql);
  console.log('\nPronto: o banco foi atualizado. Agora aperte Ctrl+F5 no site.');
} catch (e) {
  console.error(`\nNão deu certo (nada foi alterado): ${e.message}`);
  if (/password authentication failed/i.test(e.message)) console.error('A senha está errada.');
  process.exitCode = 1;
} finally {
  await cliente.end().catch(() => {});
}
