import Link from 'next/link';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'soft' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANTES: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-dark',
  soft: 'bg-primary-soft text-primary-ink hover:brightness-95 dark:hover:brightness-125',
  outline: 'border border-border bg-surface text-text hover:bg-bg',
  ghost: 'text-muted hover:bg-bg hover:text-text',
  danger: 'bg-danger-soft text-danger-ink hover:brightness-95 dark:hover:brightness-125',
};

const TAMANHOS: Record<ButtonSize, string> = {
  // Em telas de toque o alvo mínimo é 44px (pointer-coarse).
  sm: 'h-8 gap-1.5 px-3 text-[13px] pointer-coarse:h-11',
  md: 'h-10 gap-2 px-4 text-[14px] pointer-coarse:h-11',
  lg: 'h-11 w-full gap-2 px-5 text-[15px]',
};

export function buttonClasses(variant: ButtonVariant = 'primary', size: ButtonSize = 'md'): string {
  return cn(
    'inline-flex shrink-0 items-center justify-center rounded-control font-medium whitespace-nowrap transition-[background-color,color,transform] active:translate-y-px',
    'disabled:pointer-events-none disabled:opacity-60',
    VARIANTES[variant],
    TAMANHOS[size],
  );
}

type ButtonProps = ComponentProps<'button'> & { variant?: ButtonVariant; size?: ButtonSize };

export function Button({ variant, size, className, type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={cn(buttonClasses(variant, size), className)} {...props} />;
}

type ButtonLinkProps = ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize };

export function ButtonLink({ variant, size, className, ...props }: ButtonLinkProps) {
  return <Link className={cn(buttonClasses(variant, size), className)} {...props} />;
}

type ExternalButtonProps = ComponentProps<'a'> & { variant?: ButtonVariant; size?: ButtonSize };

/** Link para sistema externo: abre em nova aba e avisa o leitor de tela. */
export function ExternalButton({
  variant,
  size,
  className,
  children,
  ...props
}: ExternalButtonProps) {
  return (
    <a
      target="_blank"
      rel="noopener noreferrer"
      className={cn(buttonClasses(variant, size), className)}
      {...props}
    >
      {children}
      <span className="sr-only"> (abre em nova aba)</span>
    </a>
  );
}
