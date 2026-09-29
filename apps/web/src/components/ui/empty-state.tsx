import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Card } from './card';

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
    <Card
      className={cn('flex flex-col items-center gap-2 px-6 py-10 text-center lg:py-12', className)}
    >
      {icone ? (
        <span className="mb-1 inline-flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary-ink">
          {icone}
        </span>
      ) : null}
      <p className="text-[15px] font-semibold text-text">{titulo}</p>
      {descricao ? <p className="max-w-md text-[13px] leading-5 text-muted">{descricao}</p> : null}
      {acao ? <div className="mt-2">{acao}</div> : null}
    </Card>
  );
}
