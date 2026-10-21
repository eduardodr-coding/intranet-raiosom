import type { NextConfig } from 'next';

// Um único .env na raiz do monorepo. Não sobrescreve variáveis já definidas
// (em produção elas vêm do docker compose).
try {
  process.loadEnvFile(new URL('../../.env', import.meta.url));
} catch {
  // sem .env: segue com o ambiente do processo
}

// Subcaminho em que o site é servido (raiosom.com.br/intranet). Vazio em desenvolvimento.
// Aceita "intranet" ou "/intranet/" (sempre vira "/intranet").
const bruto = (process.env.INTRANET_BASE_PATH ?? '').trim().replace(/^\/+|\/+$/g, '');
const basePath = bruto ? `/${bruto}` : '';

const config: NextConfig = {
  ...(basePath ? { basePath } : {}),
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
    // Faixa "dados de demonstração" e campos de teste só aparecem no modo demonstração.
    NEXT_PUBLIC_INTRANET_DEMO:
      process.env.INTRANET_DEMO === '1' && process.env.NODE_ENV !== 'production' ? '1' : '',
  },
  // Acesso direto ao banco: carregados pelo Node em tempo de execução, não empacotados.
  serverExternalPackages: ['@intranet/db', '@prisma/client', '@prisma/adapter-pg', 'pg', 'argon2'],
  // Os testes e2e sobem um segundo servidor (INTRANET_CHAT=0) com a própria pasta de build.
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
  // Na hospedagem (Node) roda-se `next start` com o repositório instalado: o modo standalone não
  // leva os pacotes do workspace (@intranet/db). Ligue NEXT_STANDALONE=1 só para gerar imagem Docker.
  ...(process.env.NEXT_STANDALONE === '1' ? { output: 'standalone' as const } : {}),
  poweredByHeader: false,
  reactStrictMode: true,
  // Pacote do monorepo publicado como TypeScript fonte.
  transpilePackages: ['@intranet/fixtures'],
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  // Fotos e anexos do mural sobem pela server action: o padrão do Next (1 MB) não comporta 6
  // imagens, mesmo reduzidas no navegador.
  experimental: {
    serverActions: {
      bodySizeLimit: '8mb',
      // Atrás do proxy da hospedagem, o cabeçalho Host pode chegar diferente do endereço público e
      // o Next recusaria as ações ("Invalid Server Actions request"). Liste aqui o domínio público,
      // ex.: INTRANET_PUBLIC_HOST=raiosom.com.br (vários separados por vírgula).
      allowedOrigins: (process.env.INTRANET_PUBLIC_HOST ?? '')
        .split(',')
        .map((h) => h.trim())
        .filter(Boolean),
    },
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          // Domínio público: nada da intranet entra em buscador, mesmo se alguém colar o link.
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
          // Só com HTTPS funcionando (INTRANET_HTTPS=1): o navegador passa a exigir HTTPS neste domínio.
          // Começa com 1 dia; depois de uma semana sem problema, suba para 31536000 (1 ano).
          ...(process.env.INTRANET_HTTPS === '1'
            ? [
                {
                  key: 'Strict-Transport-Security',
                  value: `max-age=${process.env.INTRANET_HSTS_SEGUNDOS ?? '86400'}`,
                },
              ]
            : []),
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
