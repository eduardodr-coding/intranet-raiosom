// Cliente Prisma para scripts (seeds). A aplicação usa o PrismaService.
import { criarAdaptadorPg } from '@intranet/db';
import { config } from 'dotenv';
import { PrismaClient } from '../src/generated/prisma/client.js';

config({ path: new URL('../../../.env', import.meta.url), quiet: true });

export function criarPrisma(): PrismaClient {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL não definida');
  // Mesmo tratamento de TLS do site (DB_SSL_VERIFICAR) e suporte a ?schema=.
  return new PrismaClient({ adapter: criarAdaptadorPg(url) });
}
