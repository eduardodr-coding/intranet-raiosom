import Link from 'next/link';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

export function chipClasses(ativo: boolean): string {
  return cn(
    'inline-flex shrink-0 items-center rounded-full px-3 py-1.5 text-[12px] leading-[normal] font-medium whitespace-nowrap transition-colors lg:px-3.5 lg:py-[7px] lg:text-[13px]',
    ativo
      ? 'bg-primary text-on-primary'
      : 'border border-border bg-surface text-muted hover:border-primary hover:text-primary-ink',
  );
}

/** Chip de filtro como link: funciona sem JS e o filtro fica na URL. */
export function ChipLink({
  ativo,
  className,
  ...props
}: ComponentProps<typeof Link> & { ativo: boolean }) {
  return (
    <Link
      aria-current={ativo ? 'true' : undefined}
      scroll={false}
      className={cn(chipClasses(ativo), className)}
      {...props}
    />
  );
}

/** Linha de chips que rola na horizontal no mobile. */
export function ChipRow({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        '-mx-4 scrollbar-none flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0',
        className,
      )}
      {...props}
    />
  );
}
