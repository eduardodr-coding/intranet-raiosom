import { initials } from '@intranet/shared';
import { cn } from '@/lib/cn';

type AvatarTone = 'primary' | 'accent';

const TONS: Record<AvatarTone, string> = {
  primary: 'bg-primary-soft text-primary-ink',
  accent: 'bg-accent-soft text-accent-ink',
};

/** Cor estável por pessoa. */
export function toneFor(seed: string): AvatarTone {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % 2 === 0 ? 'primary' : 'accent';
}

/**
 * Avatar com foto (quando houver) ou iniciais. Decorativo (aria-hidden) porque o nome aparece ao lado;
 * passe `label` quando estiver sozinho.
 */
export function Avatar({
  nome,
  sigla,
  src,
  size = 40,
  sizeClassName,
  tone,
  label,
  className,
}: {
  nome: string;
  sigla?: string;
  /** URL da foto (avatarUrl dos DTOs). Sem ela, mostra as iniciais. */
  src?: string | null;
  size?: number;
  sizeClassName?: string;
  tone?: AvatarTone;
  label?: string;
  className?: string;
}) {
  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full leading-none font-semibold select-none',
        TONS[tone ?? toneFor(nome)],
        sizeClassName,
        className,
      )}
      style={
        sizeClassName ? undefined : { width: size, height: size, fontSize: Math.round(size * 0.36) }
      }
    >
      {src ? (
        // Foto servida pela própria intranet (sem otimizador: já chega em 512px webp).
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
      ) : (
        (sigla ?? initials(nome))
      )}
    </span>
  );
}
