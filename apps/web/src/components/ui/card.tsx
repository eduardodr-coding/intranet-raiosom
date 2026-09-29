import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

/** Card padrão do design system: fundo surface, borda border, raio 12. */
export function Card({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div className={cn('rounded-card border border-border bg-surface', className)} {...props} />
  );
}

export function CardTitle({ className, ...props }: ComponentProps<'h2'>) {
  return (
    <h2
      className={cn('text-[15px] leading-[normal] font-bold text-text lg:text-[16px]', className)}
      {...props}
    />
  );
}
