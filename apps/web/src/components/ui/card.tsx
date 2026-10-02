import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Superfície de cartão: borda leve + sombra em repouso (shadow-card). */
export const cartao = 'rounded-card border border-border bg-surface shadow-card';

export function Card({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn(cartao, className)} {...props} />;
}

export function CardTitle({ className, ...props }: ComponentProps<'h2'>) {
  return <h2 className={cn('font-titulo text-[16px] font-bold text-text', className)} {...props} />;
}

/** Cabeçalho de painel: título à esquerda, contagem ou apoio à direita. */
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
        'flex items-center justify-between gap-3 border-b border-border px-4 py-3 lg:px-5',
        className,
      )}
    >
      <CardTitle id={id}>{titulo}</CardTitle>
      {apoio ? <span className="text-[12px] text-muted">{apoio}</span> : null}
    </div>
  );
}

/** Título de seção da página. */
export function SectionTitle({
  titulo,
  id,
  acao,
  className,
}: {
  titulo: string;
  id?: string;
  acao?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3', className)}>
      <h2 id={id} className="font-titulo text-[18px] font-bold text-text">
        {titulo}
      </h2>
      {acao}
    </div>
  );
}
