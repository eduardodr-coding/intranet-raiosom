import { THEMES } from '@intranet/shared';
import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Instrument_Sans, JetBrains_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import { ThemeProvider } from '@/components/layout/theme';
import './globals.css';

// Títulos com personalidade, texto legível e números em mono (ramais, horários, CRM).
const titulo = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-titulo',
  display: 'swap',
});
const corpo = Instrument_Sans({
  subsets: ['latin'],
  variable: '--font-corpo',
  display: 'swap',
});
const dados = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-dados',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: 'Intranet Raio Som', template: '%s · Intranet Raio Som' },
  description: 'Intranet do Centro Clínico Raio Som. Uso interno.',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: THEMES.light.rail },
    { media: '(prefers-color-scheme: dark)', color: THEMES.dark.rail },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // suppressHydrationWarning: o next-themes grava data-theme antes da hidratação (sem flash).
    <html
      lang="pt-BR"
      className={`${titulo.variable} ${corpo.variable} ${dados.variable}`}
      suppressHydrationWarning
    >
      <body>
        <a
          href="#conteudo"
          className="sr-only z-[60] rounded-control bg-accent px-4 py-2 font-semibold text-rail focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Pular para o conteúdo
        </a>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
