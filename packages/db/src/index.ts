import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.js';

export { Prisma, PrismaClient } from './generated/prisma/client.js';
export type * from './generated/prisma/client.js';
export * from './senha.js';

/**
 * TLS do banco: `sslmode=require` na URL liga o TLS COM verificação do certificado. Se o provedor
 * estiver com o certificado vencido a conexão cai; DB_SSL_VERIFICAR=0 mantém a criptografia mas
 * deixa de verificar quem está do outro lado. É um desvio temporário: corrija o certificado no
 * provedor e volte para 1 (o padrão).
 */
function configuracaoDaConexao(url: string) {
  const u = new URL(url);
  const exigeTls = u.searchParams.has('sslmode') && u.searchParams.get('sslmode') !== 'disable';
  // ?schema=nome: o Prisma usa o schema indicado (os testes rodam num schema à parte).
  const schema = u.searchParams.get('schema') ?? undefined;
  u.searchParams.delete('sslmode');
  u.searchParams.delete('uselibpqcompat');
  u.searchParams.delete('schema');
  return {
    schema,
    connectionString: u.toString(),
    max: Number(process.env.DB_POOL_MAX ?? 5),
    ssl: exigeTls ? { rejectUnauthorized: process.env.DB_SSL_VERIFICAR !== '0' } : undefined,
  };
}

/** Adaptador pg com o TLS do banco já tratado (usado também pelos seeds da API). */
export function criarAdaptadorPg(url: string) {
  const { schema, ...conexao } = configuracaoDaConexao(url);
  return new PrismaPg(conexao, schema ? { schema } : undefined);
}

/**
 * Um cliente por processo (em desenvolvimento o Next recarrega módulos; sem guardar no global
 * cada recarga abriria um pool novo e esgotaria as conexões do plano).
 */
const guarda = globalThis as unknown as { __intranetPrisma?: PrismaClient };

export function prisma(): PrismaClient {
  if (guarda.__intranetPrisma) return guarda.__intranetPrisma;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL não definida');
  const cliente = new PrismaClient({ adapter: criarAdaptadorPg(url) });
  guarda.__intranetPrisma = cliente;
  return cliente;
}
