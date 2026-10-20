import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from '@/components/layout/logo';
import { ThemeToggleButton } from '@/components/layout/theme';
import { Orbita } from '@/components/ui/orbita';

/**
 * Login e troca de senha. Desktop: painel da marca à esquerda (faixa marinho com as órbitas
 * do logo) e o formulário à direita. Celular: só o formulário, com o logo acima.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-bg lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative isolate hidden flex-col justify-between overflow-hidden bg-rail p-10 text-on-primary lg:flex xl:p-14">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[radial-gradient(110%_90%_at_100%_100%,var(--primary-dark)_0%,transparent_65%)]"
        />
        <Orbita className="-z-10" />
        <Link
          href="/"
          aria-label="Raio Som Intranet: página inicial"
          className="self-start rounded-[4px] focus-visible:outline-on-primary"
        >
          <Image
            src="/brand/logo-raiosom-branco.png"
            alt=""
            width={935}
            height={281}
            priority
            className="h-14 w-auto"
          />
        </Link>
        <div className="flex max-w-[420px] flex-col gap-4">
          <p className="font-titulo text-[30px] leading-[1.15] font-bold tracking-[-0.02em] xl:text-[34px]">
            Ramais, convênios, médicos e avisos da clínica em um só lugar.
          </p>
          <p className="text-[15px] leading-relaxed text-on-primary/75">
            A intranet do Centro Clínico Raio Som. Uso interno, só na rede da clínica.
          </p>
        </div>
        <div className="flex items-center gap-3 text-[12.5px] text-on-primary/75">
          <Image
            src="/brand/selo-padi.png"
            alt="Qualidade PADI acreditada pelo CBR"
            width={44}
            height={44}
            className="rounded-full bg-seal p-0.5"
          />
          <span>
            Qualidade PADI acreditada pelo CBR
            <br />
            Desenvolvido por <span className="font-semibold text-on-primary">Eduardo Dorneles</span>
          </span>
        </div>
      </aside>

      <div className="flex min-h-dvh flex-col">
        <div className="flex items-center justify-between px-4 pt-3 sm:px-6 sm:pt-4 lg:justify-end">
          <Logo altura={40} className="lg:hidden" />
          <ThemeToggleButton />
        </div>
        <main id="conteudo" className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
          <div className="flex w-full max-w-[400px] animate-entrar flex-col gap-6">{children}</div>
        </main>
        <footer className="flex items-center justify-center gap-3 px-4 pb-8 text-[12px] text-muted lg:hidden">
          <Image
            src="/brand/selo-padi.png"
            alt="Qualidade PADI acreditada pelo CBR"
            width={36}
            height={36}
            className="rounded-full bg-seal p-0.5"
          />
          <span>
            Centro Clínico Raio Som · Uso interno
            <br />
            Desenvolvido por <span className="font-semibold text-text">Eduardo Dorneles</span>
          </span>
        </footer>
      </div>
    </div>
  );
}
