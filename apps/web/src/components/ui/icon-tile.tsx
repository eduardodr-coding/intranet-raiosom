import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Caixa de ícone (ou sigla em mono, para convênios). Decorativa: o nome aparece ao lado.
 * Dentro de um `group`, inverte as cores no hover.
 */
export function IconTile({
  children,
  sigla,
  tone = 'primary',
  className,
}: {
  children?: ReactNode;
  sigla?: string;
  tone?: 'accent' | 'primary';
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-control border transition-colors duration-300',
        tone === 'accent'
          ? 'border-accent/30 bg-accent-soft text-accent-ink group-hover:border-accent group-hover:bg-accent group-hover:text-rail'
          : 'border-primary/15 bg-primary-soft text-primary-ink group-hover:border-primary group-hover:bg-primary group-hover:text-on-primary',
        sigla && 'font-mono text-[12px] font-semibold tracking-[0.04em]',
        className,
      )}
    >
      {children ?? sigla}
    </span>
  );
}
