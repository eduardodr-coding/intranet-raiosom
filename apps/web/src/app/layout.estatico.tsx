import type { ReactNode } from 'react';
import { Inter, Manrope } from 'next/font/google';
import { ThemeProvider } from '@/components/layout/theme';
import { Toaster } from '@/components/ui/toast';
import './globals.css';

export { metadata, viewport } from './layout';

// Iguais ao layout do servidor: as fontes são baixadas no build e saem junto com o site.
const corpo = Inter({ subsets: ['latin'], variable: '--font-corpo', display: 'swap' });
const titulo = Manrope({ subsets: ['latin'], variable: '--font-manrope', display: 'swap' });

/**
 * Layout raiz do site em páginas prontas (hospedagem sem Node). Sem servidor não há cookie de
 * tema na hora de montar o HTML: o next-themes aplica a escolha guardada no navegador antes da
 * primeira pintura.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${corpo.variable} ${titulo.variable}`} suppressHydrationWarning>
      <body>
        <a
          href="#conteudo"
          className="sr-only z-[60] rounded-control bg-primary px-4 py-2 font-medium text-on-primary focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Pular para o conteúdo
        </a>
        <ThemeProvider temaInicial="system">{children}</ThemeProvider>
        <Toaster />
      </body>
    </html>
  );
}
