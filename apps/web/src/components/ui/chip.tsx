import Link from 'next/link';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

/** Filtros em controle segmentado. Links com o filtro na URL (funcionam sem JS). */
export function chipClasses(ativo: boolean): string {
  return cn(
    'inline-flex h-8 shrink-0 items-center pointer-coarse:h-11 rounded-[6px] px-3 text-[13px] font-medium whitespace-nowrap transition-colors',
    ativo ? 'bg-primary text-on-primary' : 'text-muted hover:bg-bg hover:text-text',
  );
}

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

export function ChipRow({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'scrollbar-none flex max-w-full gap-0.5 overflow-x-auto rounded-control border border-border bg-surface p-1',
        className,
      )}
      {...props}
    />
  );
}
