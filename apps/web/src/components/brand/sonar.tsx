import { cn } from '@/lib/cn';

/**
 * Ondas de ultrassom decorativas: anéis fixos tracejados, anéis que se expandem a partir
 * do foco e um raio atravessando. Posicione com `className` (absolute, tamanho, cor via text-*).
 */
export function Sonar({
  className,
  aneis = 3,
  raio = true,
}: {
  className?: string;
  aneis?: number;
  raio?: boolean;
}) {
  return (
    <div aria-hidden className={cn('pointer-events-none absolute', className)}>
      <svg viewBox="0 0 600 600" className="absolute inset-0 size-full" fill="none">
        {[90, 160, 230, 296].map((r, i) => (
          <circle
            key={r}
            cx="300"
            cy="300"
            r={r}
            stroke="currentColor"
            strokeOpacity={0.14 - i * 0.025}
            strokeDasharray={i > 1 ? '2 7' : undefined}
          />
        ))}
        {/* marcações de escala no anel externo */}
        {Array.from({ length: 36 }, (_, i) => {
          const a = (i * Math.PI) / 18;
          const r1 = 296;
          const r2 = i % 3 === 0 ? 282 : 289;
          return (
            <line
              key={i}
              x1={300 + r1 * Math.cos(a)}
              y1={300 + r1 * Math.sin(a)}
              x2={300 + r2 * Math.cos(a)}
              y2={300 + r2 * Math.sin(a)}
              stroke="currentColor"
              strokeOpacity={0.16}
            />
          );
        })}
        {raio ? (
          <line x1="300" y1="300" x2="560" y2="40" stroke="var(--accent)" strokeOpacity="0.55" />
        ) : null}
        <circle cx="300" cy="300" r="5" fill="var(--accent)" />
      </svg>
      {Array.from({ length: aneis }, (_, i) => (
        <span
          key={i}
          className="absolute inset-0 animate-sonar rounded-full border border-accent/60"
          style={{ animationDelay: `${(i * 4.2) / aneis}s` }}
        />
      ))}
    </div>
  );
}
