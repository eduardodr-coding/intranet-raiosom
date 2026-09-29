// Cliente Prisma para scripts (seeds). A aplicação usa o PrismaService.
import { PrismaPg } from '@prisma/adapter-pg';
import { config } from 'dotenv';
import { PrismaClient } from '../src/generated/prisma/client.js';

config({ path: new URL('../../../.env', import.meta.url), quiet: true });

export function criarPrisma(): PrismaClient {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL não definida');
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
}
