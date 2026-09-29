import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function EmptyState({
  titulo,
  descricao,
  acao,
  icone,
  className,
}: {
  titulo: string;
  descricao?: ReactNode;
  acao?: ReactNode;
  icone?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex animate-entrar flex-col items-center gap-2 rounded-card border border-border bg-surface px-6 py-12 text-center',
        className,
      )}
    >
      {icone ? (
        <span className="mb-2 inline-flex size-11 items-center justify-center rounded-full bg-primary-soft text-primary-ink">
          {icone}
        </span>
      ) : null}
      <p className="text-[15px] font-semibold text-text">{titulo}</p>
      {descricao ? <p className="max-w-md text-[14px] text-muted">{descricao}</p> : null}
      {acao ? <div className="mt-3">{acao}</div> : null}
    </div>
  );
}
