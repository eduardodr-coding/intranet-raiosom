import type { ReactNode } from 'react';

/**
 * Título da página. Um só padrão em todas as telas (site e painel): título em Manrope,
 * uma linha de descrição e, à direita, contagem e a ação principal.
 */
export function PageHeader({
  titulo,
  descricao,
  acao,
  lateral,
}: {
  titulo: string;
  descricao?: ReactNode;
  acao?: ReactNode;
  /** Informação curta ao lado da ação (ex.: "71 ramais"). */
  lateral?: ReactNode;
}) {
  return (
    <header className="flex animate-entrar flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
      <div className="flex min-w-0 flex-col gap-1.5">
        <h1 className="font-titulo text-[26px] leading-[1.15] font-bold tracking-[-0.02em] text-balance text-text lg:text-[32px]">
          {titulo}
        </h1>
        {descricao ? (
          <p className="max-w-[62ch] text-[14px] leading-relaxed text-muted lg:text-[15px]">
            {descricao}
          </p>
        ) : null}
      </div>
      {acao || lateral ? (
        <div className="flex shrink-0 items-center gap-4">
          {lateral ? (
            <span className="text-[13px] font-medium text-muted tabular-nums">{lateral}</span>
          ) : null}
          {acao}
        </div>
      ) : null}
    </header>
  );
}
