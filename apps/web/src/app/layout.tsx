import { THEMES } from '@intranet/shared';
import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { Inter, Manrope } from 'next/font/google';
import type { ReactNode } from 'react';
import { ThemeProvider } from '@/components/layout/theme';
import { Toaster } from '@/components/ui/toast';
import { TEMA_STORAGE_KEY } from '@/lib/tema';
import { getTemaDoCookie } from '@/lib/tema-server';
import './globals.css';

// next/font baixa as fontes no build e serve do próprio app: nada sai para o Google em runtime
// (a intranet roda só na rede interna).
const corpo = Inter({ subsets: ['latin'], variable: '--font-corpo', display: 'swap' });
const titulo = Manrope({ subsets: ['latin'], variable: '--font-manrope', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Intranet Raio Som', template: '%s · Intranet Raio Som' },
  description: 'Intranet do Centro Clínico Raio Som. Uso interno.',
  authors: [{ name: 'Eduardo Dorneles' }],
  creator: 'Eduardo Dorneles',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  // Teclado virtual encolhe o layout (dvh): a caixa de mensagem do chat sobe junto.
  interactiveWidget: 'resizes-content',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: THEMES.light.surface },
    { media: '(prefers-color-scheme: dark)', color: THEMES.dark.surface },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const tema = await getTemaDoCookie();
  // Nonce da CSP (gerado no proxy a cada requisição) para os scripts inline que são nossos.
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  // Claro/Escuro: o HTML já sai do servidor no tema certo. Sistema: o servidor não sabe o
  // tema do aparelho; o CSS (prefers-color-scheme) cobre até o next-themes assumir.
  const explicito = tema === 'light' || tema === 'dark' ? tema : undefined;

  return (
    // suppressHydrationWarning: o next-themes grava data-theme antes da hidratação (sem flash).
    <html
      lang="pt-BR"
      className={`${corpo.variable} ${titulo.variable}`}
      data-theme={explicito}
      suppressHydrationWarning
    >
      <head>
        {tema ? (
          // O cookie manda: alinha o localStorage do next-themes antes do script dele rodar,
          // para ele nunca aplicar uma escolha antiga deste navegador por cima.
          <script
            nonce={nonce}
            dangerouslySetInnerHTML={{
              __html: `try{localStorage.setItem(${JSON.stringify(TEMA_STORAGE_KEY)},${JSON.stringify(tema)})}catch(e){}`,
            }}
          />
        ) : null}
      </head>
      <body>
        <a
          href="#conteudo"
          className="sr-only z-[60] rounded-control bg-primary px-4 py-2 font-medium text-on-primary focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Pular para o conteúdo
        </a>
        <ThemeProvider temaInicial={tema ?? 'system'} nonce={nonce}>
          {children}
        </ThemeProvider>
        <Toaster />
      </body>
    </html>
  );
}
