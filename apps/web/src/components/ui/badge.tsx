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
  accent: 'bg-accent',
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

/** Etiqueta técnica: mono, maiúscula, cantos retos. Usada para categorias. */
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
        'inline-flex shrink-0 items-center rounded-[3px] px-1.5 py-[3px] font-mono text-[10.5px] leading-none font-medium tracking-[0.08em] whitespace-nowrap uppercase',
        TAG[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Situação com ponto colorido ("● Ativo"): mais discreto que uma pílula cheia. */
export function StatusDot({
  tone,
  children,
  pulsando = false,
  className,
}: {
  tone: Tone;
  children: ReactNode;
  pulsando?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-[12.5px] font-medium',
        TEXTO[tone],
        className,
      )}
    >
      <span
        aria-hidden
        className={cn('size-1.5 rounded-full', PONTO[tone], pulsando && 'animate-pulse-dot')}
      />
      {children}
    </span>
  );
}

export const TONE_PONTO = PONTO;
