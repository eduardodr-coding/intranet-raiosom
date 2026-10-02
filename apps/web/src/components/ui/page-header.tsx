import type { ReactNode } from 'react';

/** Título da página com descrição e ação opcional à direita. */
export function PageHeader({
  titulo,
  descricao,
  acao,
  lateral,
}: {
  titulo: string;
  descricao?: string;
  /** Mantido por compatibilidade: o texto curto não é mais necessário. */
  descricaoCurta?: string;
  acao?: ReactNode;
  lateral?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="font-titulo text-[24px] font-bold tracking-[-0.01em] text-text lg:text-[28px]">
          {titulo}
        </h1>
        {descricao ? <p className="text-[14px] text-muted lg:text-[15px]">{descricao}</p> : null}
      </div>
      {acao || lateral ? (
        <div className="flex items-center gap-4">
          {lateral ? <span className="text-[13px] text-muted">{lateral}</span> : null}
          {acao}
        </div>
      ) : null}
    </div>
  );
}
