import type { NextConfig } from 'next';

// Um único .env na raiz do monorepo. Não sobrescreve variáveis já definidas
// (em produção elas vêm do docker compose).
try {
  process.loadEnvFile(new URL('../../.env', import.meta.url));
} catch {
  // sem .env: segue com o ambiente do processo
}

const config: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  reactStrictMode: true,
  // Pacote do monorepo publicado como TypeScript fonte.
  transpilePackages: ['@intranet/fixtures'],
  images: {
    formats: ['image/avif', 'image/webp'],
  },
};

export default config;
