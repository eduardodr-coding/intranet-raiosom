import Image from 'next/image';
import type { ReactNode } from 'react';
import { Logo } from '@/components/layout/logo';
import { ThemeToggleButton } from '@/components/layout/theme';

/** Login e troca de senha: formulário centralizado sobre o fundo neutro. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <div className="flex justify-end px-4 pt-3 sm:px-6 sm:pt-4">
        <ThemeToggleButton />
      </div>
      <main id="conteudo" className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="flex w-full max-w-[420px] animate-entrar flex-col gap-6">
          <Logo altura={72} className="self-center" />
          <div className="flex flex-col gap-6 rounded-card border border-border bg-surface p-6 sm:p-8">
            {children}
          </div>
        </div>
      </main>
      <footer className="flex items-center justify-center gap-3 px-4 pb-8 text-[12px] text-muted">
        <Image
          src="/brand/selo-padi.png"
          alt="Qualidade PADI acreditada pelo CBR"
          width={40}
          height={40}
          className="rounded-full bg-seal p-0.5"
        />
        Centro Clínico Raio Som · Uso interno
      </footer>
    </div>
  );
}
