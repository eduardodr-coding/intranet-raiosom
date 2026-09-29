import Link from 'next/link';
import { cn } from '@/lib/cn';

/** Marca "RS / Raio Som / INTRANET". `sobrePrimary` = versão do painel azul do login. */
export function Logo({
  compacto = false,
  sobrePrimary = false,
  className,
}: {
  compacto?: boolean;
  sobrePrimary?: boolean;
  className?: string;
}) {
  return (
    <Link
      href="/"
      aria-label="Raio Som Intranet: página inicial"
      className={cn('inline-flex items-center', compacto ? 'gap-2' : 'gap-2.5', className)}
    >
      <span
        aria-hidden
        className={cn(
          'inline-flex shrink-0 items-center justify-center font-bold',
          sobrePrimary ? 'bg-surface text-primary-ink' : 'bg-primary text-on-primary',
          compacto ? 'size-8 rounded-[9px] text-[10px]' : 'size-[38px] rounded-[11px] text-[12px]',
          sobrePrimary && 'size-10 text-[13px]',
        )}
      >
        RS
      </span>
      <span aria-hidden className="flex flex-col leading-[normal]">
        <span
          className={cn(
            'font-bold',
            sobrePrimary ? 'text-on-primary' : 'text-text',
            compacto ? 'text-[15px]' : 'text-[18px]',
          )}
        >
          Raio Som
        </span>
        <span
          className={cn(
            'font-semibold text-accent',
            compacto ? 'text-[9px] tracking-[1.08px]' : 'text-[10px] tracking-[1.2px]',
          )}
        >
          INTRANET
        </span>
      </span>
    </Link>
  );
}
