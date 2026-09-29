import type { ReactNode } from 'react';
import { Sonar } from '@/components/brand/sonar';
import { Logo } from '@/components/layout/logo';

const DESTAQUES = [
  ['01', 'Chat entre setores e unidades'],
  ['02', 'Comunicados da gestão e da TI'],
  ['03', 'PACS, Webmail e chamados a um clique'],
] as const;

/** Login e troca de senha: painel escuro com as ondas da marca + formulário. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-surface">
      <aside className="relative hidden w-[46%] max-w-[680px] shrink-0 flex-col justify-between overflow-hidden bg-rail p-14 text-on-primary lg:flex">
        <div aria-hidden className="absolute inset-0 bg-film-grid" />
        <Sonar className="-bottom-72 -left-72 size-[880px] text-on-primary" aneis={4} />
        <span
          aria-hidden
          className="absolute inset-y-0 w-24 animate-scan bg-linear-to-r from-transparent via-accent/15 to-transparent"
        />
        <Logo sobreEscuro animada className="relative" />
        <div className="relative flex flex-col gap-8">
          <p className="max-w-md animate-rise font-display text-[48px] leading-[0.98] font-semibold tracking-[-0.035em]">
            A clínica inteira,
            <br />
            <span className="text-accent">na mesma tela.</span>
          </p>
          <ol className="flex flex-col gap-3">
            {DESTAQUES.map(([n, t], i) => (
              <li
                key={n}
                className="flex animate-rise items-baseline gap-4 border-t border-on-primary/10 pt-3 text-[15px] text-on-primary/80"
                style={{ animationDelay: `${150 + i * 90}ms` }}
              >
                <span className="font-mono text-[11px] text-accent">{n}</span>
                {t}
              </li>
            ))}
          </ol>
        </div>
        <p className="relative font-mono text-[11px] tracking-[0.14em] text-on-primary/50 uppercase">
          Uso interno · Centro Clínico Raio Som
        </p>
      </aside>
      <main
        id="conteudo"
        className="flex flex-1 flex-col justify-center px-6 py-10 lg:items-center lg:px-12"
      >
        <div className="flex w-full animate-rise flex-col gap-6 lg:w-[400px]">
          <Logo compacto className="self-start lg:hidden" />
          {children}
        </div>
      </main>
    </div>
  );
}
