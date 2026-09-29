import Link from 'next/link';
import type { ReactNode } from 'react';
import { Sonar } from '../brand/sonar';

/**
 * Faixa escura de abertura das páginas internas (continua o cabeçalho, como a sala de laudos).
 * Trilha em mono, título grande e, opcionalmente, ação e contagem à direita.
 */
export function PageHeader({
  titulo,
  descricao,
  descricaoCurta,
  acao,
  lateral,
}: {
  titulo: string;
  descricao: string;
  /** Texto mais curto usado no mobile. */
  descricaoCurta?: string;
  acao?: ReactNode;
  lateral?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-rail text-on-primary">
      <div aria-hidden className="absolute inset-0 bg-film-grid" />
      <Sonar className="-top-48 -right-40 hidden size-[520px] text-on-primary md:block" aneis={2} />
      <div className="relative mx-auto flex w-full max-w-[1248px] flex-col gap-5 px-4 pt-6 pb-8 lg:flex-row lg:items-end lg:justify-between lg:px-6 lg:pt-12 lg:pb-12">
        <div className="flex flex-col gap-3">
          <nav aria-label="Trilha" className="animate-fade">
            <ol className="flex items-center gap-2 font-mono text-[11px] tracking-[0.14em] uppercase">
              <li>
                <Link
                  href="/"
                  className="text-on-primary/60 transition-colors hover:text-on-primary"
                >
                  Intranet
                </Link>
              </li>
              <li aria-hidden className="text-on-primary/30">
                /
              </li>
              <li aria-current="page" className="text-accent">
                {titulo}
              </li>
            </ol>
          </nav>
          <h1 className="animate-rise font-display text-[34px] leading-[0.98] font-semibold tracking-[-0.025em] lg:text-[52px]">
            {titulo}
          </h1>
          <p
            className="max-w-xl animate-rise text-[14.5px] leading-[1.5] text-on-primary/70 lg:text-[16px]"
            style={{ animationDelay: '80ms' }}
          >
            <span className={descricaoCurta ? 'hidden lg:inline' : undefined}>{descricao}</span>
            {descricaoCurta ? <span className="lg:hidden">{descricaoCurta}</span> : null}
          </p>
        </div>
        {acao || lateral ? (
          <div className="flex animate-fade items-center gap-4" style={{ animationDelay: '160ms' }}>
            {lateral ? (
              <span className="font-mono text-[12px] tracking-[0.08em] text-on-primary/60 uppercase">
                {lateral}
              </span>
            ) : null}
            {acao}
          </div>
        ) : null}
      </div>
    </section>
  );
}
