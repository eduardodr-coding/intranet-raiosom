import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Cantoneiras de visor (como nos cantos de um exame no PACS). O pai precisa ser `relative`. */
export function Corners({ className }: { className?: string }) {
  const base = 'absolute size-3 border-accent';
  return (
    <span aria-hidden className={cn('pointer-events-none absolute inset-0', className)}>
      <span className={cn(base, '-top-px -left-px border-t-2 border-l-2')} />
      <span className={cn(base, '-top-px -right-px border-t-2 border-r-2')} />
      <span className={cn(base, '-bottom-px -left-px border-b-2 border-l-2')} />
      <span className={cn(base, '-right-px -bottom-px border-r-2 border-b-2')} />
    </span>
  );
}

/** Rótulo técnico em mono, maiúsculo e espaçado. */
export function Eyebrow({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <p
      className={cn(
        'font-mono text-[11px] font-medium tracking-[0.14em] text-muted uppercase',
        className,
      )}
    >
      {children}
    </p>
  );
}

/**
 * Título de seção: índice em mono + título + régua de medição até a borda.
 * Substitui o "título solto + chips" genérico.
 */
export function SectionTitle({
  indice,
  titulo,
  id,
  acao,
  className,
}: {
  indice: string;
  titulo: string;
  id?: string;
  acao?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap items-end gap-x-4 gap-y-3', className)}>
      <div className="flex items-baseline gap-3">
        <span aria-hidden className="font-mono text-[11px] font-medium text-accent-ink">
          {indice}
        </span>
        <h2
          id={id}
          className="font-display text-[21px] leading-none font-semibold tracking-[-0.01em] text-text lg:text-[24px]"
        >
          {titulo}
        </h2>
      </div>
      <div aria-hidden className="mb-1 hidden ruler min-w-12 flex-1 sm:block" />
      {acao}
    </div>
  );
}
