import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Cabeçalho das páginas de conteúdo. Desktop: breadcrumb + título 30px (Figma D/*).
 * Mobile: sem breadcrumb, título 24px (Figma M/*).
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
  /** Texto mais curto usado no mobile, como no Figma. */
  descricaoCurta?: string;
  acao?: ReactNode;
  lateral?: ReactNode;
}) {
  return (
    <>
      <nav aria-label="Trilha" className="hidden text-[13px] lg:block">
        <ol className="flex items-center gap-2">
          <li>
            <Link href="/" className="font-medium text-primary-ink hover:underline">
              Início
            </Link>
          </li>
          <li aria-hidden className="text-muted">
            ›
          </li>
          <li aria-current="page" className="text-muted">
            {titulo}
          </li>
        </ol>
      </nav>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-1 lg:gap-1.5">
          <h1 className="text-[24px] leading-[normal] font-bold text-text lg:text-[30px]">
            {titulo}
          </h1>
          <p
            className={cn(
              'text-[14px] leading-5 text-muted lg:text-[15px] lg:leading-[normal]',
              descricaoCurta && 'hidden lg:block',
            )}
          >
            {descricao}
          </p>
          {descricaoCurta ? (
            <p className="text-[14px] leading-5 text-muted lg:hidden">{descricaoCurta}</p>
          ) : null}
        </div>
        {acao}
        {lateral ? <div className="hidden text-[14px] text-muted lg:block">{lateral}</div> : null}
      </div>
    </>
  );
}
