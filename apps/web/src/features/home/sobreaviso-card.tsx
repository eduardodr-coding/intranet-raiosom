import type { SobreavisoDTO } from '@intranet/shared';
import Link from 'next/link';
import { Corners } from '@/components/brand/decor';
import { Avatar } from '@/components/ui/avatar';
import { Phone } from '@/components/ui/phone';
import { cn } from '@/lib/cn';

/**
 * Quem está de sobreaviso agora, com indicador "ao vivo".
 * `escuro` = versão translúcida da abertura da home; senão, painel claro (página Ramais).
 */
export function SobreavisoCard({
  pessoas,
  escuro = false,
  descricao = 'Urgências de TI fora do horário comercial.',
  className,
}: {
  pessoas: SobreavisoDTO[];
  escuro?: boolean;
  descricao?: string;
  className?: string;
}) {
  return (
    <section
      aria-labelledby="sobreaviso-titulo"
      className={cn(
        'relative flex flex-col gap-4 rounded-card p-5',
        escuro
          ? 'border border-on-primary/12 bg-on-primary/[0.04] text-on-primary backdrop-blur-sm'
          : 'border border-border bg-surface',
        className,
      )}
    >
      {escuro ? <Corners /> : null}
      <div className="flex flex-col gap-1.5">
        <h2
          id="sobreaviso-titulo"
          className={cn(
            'flex items-center gap-2 font-mono text-[11px] font-medium tracking-[0.14em] uppercase',
            escuro ? 'text-accent' : 'text-accent-ink',
          )}
        >
          <span
            aria-hidden
            className={cn(
              'size-2 rounded-full',
              pessoas.length ? 'animate-pulse-dot bg-success' : 'bg-muted',
            )}
          />
          De sobreaviso agora
        </h2>
        <p className={cn('text-[13px]', escuro ? 'text-on-primary/60' : 'text-muted')}>
          {descricao}
        </p>
      </div>

      {pessoas.length === 0 ? (
        <p className={cn('text-[14px]', escuro ? 'text-on-primary/70' : 'text-muted')}>
          Ninguém escalado para este período.
        </p>
      ) : (
        <ul className="flex flex-col gap-3.5">
          {pessoas.map((p, i) => (
            <li
              key={p.id}
              className="flex animate-rise items-center gap-3"
              style={{ animationDelay: `${200 + i * 90}ms` }}
            >
              <Avatar
                nome={p.nome}
                size={40}
                tone={i === 0 ? 'accent' : escuro ? 'primary' : 'rail'}
              />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-[14.5px] font-semibold">{p.nome}</span>
                {p.rotulo ? (
                  <span
                    className={cn(
                      'truncate text-[12px]',
                      escuro ? 'text-on-primary/55' : 'text-muted',
                    )}
                  >
                    {p.rotulo}
                  </span>
                ) : null}
              </div>
              <Phone
                numero={p.telefone}
                className={cn(
                  'shrink-0 font-mono text-[13px] font-medium whitespace-nowrap',
                  escuro && 'text-on-primary hover:text-accent',
                )}
              />
            </li>
          ))}
        </ul>
      )}

      {escuro ? (
        <Link
          href="/ramais"
          className="group mt-1 flex items-center justify-between border-t border-on-primary/10 pt-3.5 text-[13px] font-medium text-on-primary/70 transition-colors hover:text-on-primary"
        >
          Todos os contatos
          <span aria-hidden className="transition-transform group-hover:translate-x-1">
            →
          </span>
        </Link>
      ) : null}
    </section>
  );
}
