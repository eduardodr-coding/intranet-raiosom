import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type Tone = 'primary' | 'accent' | 'success' | 'warning' | 'danger';

const TAG: Record<Tone, string> = {
  primary: 'bg-primary-soft text-primary-ink',
  accent: 'bg-accent-soft text-accent-ink',
  success: 'bg-success-soft text-success-ink',
  warning: 'bg-warning-soft text-warning-ink',
  danger: 'bg-danger-soft text-danger-ink',
};

const PONTO: Record<Tone, string> = {
  primary: 'bg-primary',
  accent: 'bg-accent-ink',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
};

const TEXTO: Record<Tone, string> = {
  primary: 'text-primary-ink',
  accent: 'text-accent-ink',
  success: 'text-success-ink',
  warning: 'text-warning-ink',
  danger: 'text-danger-ink',
};

/** Etiqueta pequena com fundo suave (categorias). */
export function Badge({
  tone = 'primary',
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-[6px] px-2 py-0.5 text-[12px] font-medium whitespace-nowrap',
        TAG[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Situação com ponto colorido ("● Ativo"). */
export function StatusDot({
  tone,
  children,
  className,
}: {
  tone: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-[13px] font-medium',
        TEXTO[tone],
        className,
      )}
    >
      <span aria-hidden className={cn('size-2 rounded-full', PONTO[tone])} />
      {children}
    </span>
  );
}
