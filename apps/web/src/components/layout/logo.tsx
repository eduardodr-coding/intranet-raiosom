import Link from 'next/link';
import { cn } from '@/lib/cn';
import { LogoMark } from '../brand/logo-mark';

/** Marca + "Raio Som" + INTRANET. `sobreEscuro` para faixas escuras (cabeçalho, login). */
export function Logo({
  compacto = false,
  sobreEscuro = false,
  animada = false,
  className,
}: {
  compacto?: boolean;
  sobreEscuro?: boolean;
  animada?: boolean;
  className?: string;
}) {
  return (
    <Link
      href="/"
      aria-label="Raio Som Intranet: página inicial"
      className={cn('group inline-flex items-center gap-2.5', className)}
    >
      <LogoMark
        animada={animada}
        className={cn(
          'transition-transform duration-300 group-hover:-rotate-6',
          compacto ? 'size-8' : 'size-9',
        )}
      />
      <span aria-hidden className="flex flex-col whitespace-nowrap">
        <span
          className={cn(
            'font-display leading-none font-semibold tracking-[-0.01em]',
            sobreEscuro ? 'text-on-primary' : 'text-text',
            compacto ? 'text-[16px]' : 'text-[18px]',
          )}
        >
          Raio Som
        </span>
        <span className="mt-1 font-mono text-[9.5px] leading-none tracking-[0.28em] text-accent">
          INTRANET
        </span>
      </span>
    </Link>
  );
}
