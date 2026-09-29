import { config } from 'dotenv';
import { defineConfig, env } from 'prisma/config';

// Um único .env na raiz do monorepo (em produção as variáveis vêm do docker compose).
config({ path: new URL('../../.env', import.meta.url), quiet: true });

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
