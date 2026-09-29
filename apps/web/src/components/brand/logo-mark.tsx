import { cn } from '@/lib/cn';

/**
 * Marca: ondas de ultrassom ("Som") saindo de um foco, cortadas por um raio ("Raio").
 * Arcos com centro em (11, 29); raio diagonal em verde-água.
 */
export function LogoMark({
  className,
  animada = false,
}: {
  className?: string;
  animada?: boolean;
}) {
  const arcos = [7, 12, 17];
  return (
    <svg viewBox="0 0 40 40" aria-hidden className={cn('shrink-0', className)}>
      <rect width="40" height="40" rx="9" fill="var(--primary)" />
      <g fill="none" strokeLinecap="round" strokeWidth="2.6">
        {arcos.map((r, i) => (
          <path
            key={r}
            d={`M11 ${29 - r} A ${r} ${r} 0 0 1 ${11 + r} 29`}
            stroke="var(--on-primary)"
            strokeOpacity={1 - i * 0.28}
            pathLength={100}
            strokeDasharray={100}
            className={animada ? 'animate-draw' : undefined}
            style={
              animada
                ? { animationDelay: `${i * 120}ms`, ['--comprimento' as string]: 100 }
                : undefined
            }
          />
        ))}
        <path d="M11 29 L31 9" stroke="var(--accent)" strokeWidth="2.8" />
      </g>
      <circle cx="11" cy="29" r="2.6" fill="var(--accent)" />
    </svg>
  );
}
