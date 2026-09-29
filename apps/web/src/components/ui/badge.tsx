import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type Tone = 'primary' | 'accent' | 'success' | 'warning' | 'danger';

const TONS: Record<Tone, string> = {
  primary: 'bg-primary-soft text-primary-ink',
  accent: 'bg-accent-soft text-accent-ink',
  success: 'bg-success-soft text-success-ink',
  warning: 'bg-warning-soft text-warning-ink',
  danger: 'bg-danger-soft text-danger-ink',
};

/** Selo em pílula com fundo *-soft. Mobile 11px, desktop 12px (Figma). */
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
        'inline-flex shrink-0 items-center rounded-full px-[9px] py-[3px] text-[11px] leading-[normal] font-semibold whitespace-nowrap lg:px-2.5 lg:py-1 lg:text-[12px]',
        TONS[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
