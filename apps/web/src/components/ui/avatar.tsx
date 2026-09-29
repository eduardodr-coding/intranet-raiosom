import { initials } from '@intranet/shared';
import { cn } from '@/lib/cn';

type AvatarTone = 'primary' | 'accent' | 'rail';

const TONS: Record<AvatarTone, string> = {
  primary: 'bg-primary',
  accent: 'bg-accent',
  rail: 'bg-rail',
};
const ORDEM: AvatarTone[] = ['accent', 'primary', 'rail'];

/** Cor estável por pessoa (o Figma alterna accent, primary e rail). */
export function toneFor(seed: string): AvatarTone {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return ORDEM[h % ORDEM.length]!;
}

/**
 * Avatar com iniciais. É decorativo (aria-hidden) porque o nome sempre aparece ao lado;
 * passe `label` quando ele estiver sozinho.
 * Tamanho: `size` em px (fonte = 36% do diâmetro, como no Figma) ou `sizeClassName`
 * para tamanhos responsivos (ex.: "size-10 text-[14px] lg:size-11 lg:text-[16px]").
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
        'inline-flex shrink-0 items-center justify-center rounded-full leading-[normal] font-semibold text-on-primary select-none',
        TONS[tone ?? toneFor(nome)],
        sizeClassName,
        className,
      )}
      style={
        sizeClassName ? undefined : { width: size, height: size, fontSize: Math.round(size * 0.36) }
      }
    >
      {texto}
    </span>
  );
}
