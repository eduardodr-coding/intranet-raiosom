import type { NextConfig } from 'next';

// Um único .env na raiz do monorepo. Não sobrescreve variáveis já definidas
// (em produção elas vêm do docker compose).
try {
  process.loadEnvFile(new URL('../../.env', import.meta.url));
} catch {
  // sem .env: segue com o ambiente do processo
}

const config: NextConfig = {
  // Os testes e2e sobem um segundo servidor (INTRANET_CHAT=0) com a própria pasta de build.
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
  output: 'standalone',
  poweredByHeader: false,
  reactStrictMode: true,
  // Pacote do monorepo publicado como TypeScript fonte.
  transpilePackages: ['@intranet/fixtures'],
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  // Fotos e anexos do mural sobem pela server action: o padrão do Next (1 MB) não comporta 6
  // imagens, mesmo reduzidas no navegador.
  experimental: { serverActions: { bodySizeLimit: '8mb' } },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'same-origin' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          {
            key: 'Permissions-Policy',
            value:
              'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
          },
        ],
      },
    ];
  },
};

export default config;
