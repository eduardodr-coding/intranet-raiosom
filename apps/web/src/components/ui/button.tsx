import Link from 'next/link';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

export type ButtonVariant =
  'primary' | 'accent' | 'soft' | 'outline' | 'ghost' | 'inverse' | 'onDark' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANTES: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-dark',
  /** Chamada principal sobre a faixa escura. */
  accent: 'bg-accent text-rail hover:brightness-110',
  soft: 'bg-primary-soft text-primary-ink hover:bg-primary hover:text-on-primary',
  outline: 'border border-border bg-surface text-text hover:border-text',
  ghost: 'text-muted hover:bg-bg hover:text-text',
  inverse: 'bg-surface text-primary-ink hover:bg-primary-soft',
  onDark:
    'border border-on-primary/20 text-on-primary hover:border-on-primary/50 hover:bg-on-primary/5',
  danger: 'bg-danger-soft text-danger-ink hover:bg-danger hover:text-on-primary',
};

const TAMANHOS: Record<ButtonSize, string> = {
  sm: 'h-8 gap-1.5 px-3 text-[13px]',
  md: 'h-10 gap-2 px-4 text-[14px]',
  lg: 'h-12 w-full gap-2 px-5 text-[15px]',
};

export function buttonClasses(variant: ButtonVariant = 'primary', size: ButtonSize = 'md'): string {
  return cn(
    'group/btn inline-flex shrink-0 items-center justify-center rounded-control font-semibold whitespace-nowrap',
    'transition-[background-color,color,border-color,filter,transform] duration-200 active:translate-y-px',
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

/** Seta que desliza no hover do botão/linha pai (`group`). */
export function Seta({ externa = false, className }: { externa?: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-block transition-transform duration-300 ease-out',
        externa
          ? 'group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5'
          : 'group-hover:translate-x-1 group-hover/btn:translate-x-1',
        className,
      )}
    >
      {externa ? '↗' : '→'}
    </span>
  );
}
