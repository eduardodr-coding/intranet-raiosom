import { cn } from '@/lib/cn';

/**
 * Bloco com sigla (WM, PX, CV...) usado em atalhos, serviços e convênios.
 * accent = sistemas externos; primary = páginas internas. Decorativo: o nome aparece ao lado.
 */
export function IconTile({
  sigla,
  tone = 'accent',
  className,
}: {
  sigla: string;
  tone?: 'accent' | 'primary';
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center leading-[normal] font-bold select-none',
        tone === 'accent' ? 'bg-accent-soft text-accent-ink' : 'bg-primary-soft text-primary-ink',
        className,
      )}
    >
      {sigla}
    </span>
  );
}
