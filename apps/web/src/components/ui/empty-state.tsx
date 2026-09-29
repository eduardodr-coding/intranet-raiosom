import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Sonar } from '../brand/sonar';

/** Estado vazio com a onda de ultrassom ao fundo: "nada no radar por enquanto". */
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
        'relative flex animate-fade flex-col items-center gap-2 overflow-hidden rounded-card border border-dashed border-border bg-surface px-6 py-12 text-center lg:py-14',
        className,
      )}
    >
      <div className="relative mb-3 grid size-24 place-items-center text-primary-ink">
        <Sonar className="inset-0 text-primary-ink" aneis={2} raio={false} />
        {icone ? <span className="relative">{icone}</span> : null}
      </div>
      <p className="font-display text-[18px] font-semibold text-text">{titulo}</p>
      {descricao ? (
        <p className="max-w-md text-[13.5px] leading-[1.55] text-muted">{descricao}</p>
      ) : null}
      {acao ? <div className="relative mt-3">{acao}</div> : null}
    </div>
  );
}
