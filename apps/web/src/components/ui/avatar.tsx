import { initials } from '@intranet/shared';
import { cn } from '@/lib/cn';

type AvatarTone = 'primary' | 'accent' | 'rail';

const TONS: Record<AvatarTone, string> = {
  primary: 'bg-primary text-on-primary',
  accent: 'bg-accent text-rail',
  rail: 'bg-rail text-on-primary',
};
const ORDEM: AvatarTone[] = ['primary', 'rail', 'accent'];

/** Cor estável por pessoa. */
export function toneFor(seed: string): AvatarTone {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return ORDEM[h % ORDEM.length]!;
}

/**
 * Avatar com iniciais em formato de "crachá" (quadrado arredondado, não círculo).
 * Decorativo (aria-hidden) porque o nome aparece ao lado; passe `label` quando estiver sozinho.
 * Tamanho: `size` em px ou `sizeClassName` para tamanhos responsivos.
 */
export function Avatar({
  nome,
  sigla,
  size = 40,
  sizeClassName,
  tone,
  label,
  className,
}: {
  nome: string;
  sigla?: string;
  size?: number;
  sizeClassName?: string;
  tone?: AvatarTone;
  label?: string;
  className?: string;
}) {
  const texto = sigla ?? initials(nome);
  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-[28%] font-display leading-none font-semibold tracking-[0.02em] select-none',
        TONS[tone ?? toneFor(nome)],
        sizeClassName,
        className,
      )}
      style={
        sizeClassName ? undefined : { width: size, height: size, fontSize: Math.round(size * 0.38) }
      }
    >
      {texto}
    </span>
  );
}
