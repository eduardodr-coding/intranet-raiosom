import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Superfície padrão: fundo surface, borda fina, cantos retos. */
export function Card({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div className={cn('rounded-card border border-border bg-surface', className)} {...props} />
  );
}

export function CardTitle({ className, ...props }: ComponentProps<'h2'>) {
  return (
    <h2
      className={cn(
        'font-display text-[16px] font-semibold tracking-[-0.005em] text-text lg:text-[17px]',
        className,
      )}
      {...props}
    />
  );
}

/** Cabeçalho de painel: título à esquerda, apoio (mono) à direita, linha abaixo. */
export function PanelHeader({
  titulo,
  id,
  apoio,
  className,
}: {
  titulo: string;
  id?: string;
  apoio?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex items-baseline justify-between gap-3 border-b border-border px-4 py-3.5 lg:px-5',
        className,
      )}
    >
      <CardTitle id={id}>{titulo}</CardTitle>
      {apoio ? (
        <span className="font-mono text-[11px] tracking-[0.08em] text-muted uppercase">
          {apoio}
        </span>
      ) : null}
    </div>
  );
}
