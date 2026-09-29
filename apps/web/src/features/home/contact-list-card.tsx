import Link from 'next/link';
import { CardTitle } from '@/components/ui/card';
import { Phone } from '@/components/ui/phone';
import { cn } from '@/lib/cn';

export interface ContatoItem {
  id: string;
  rotulo: string;
  valor: string;
  /** Telefone vira link tel:; ramal fica como texto. */
  telefone?: boolean;
}

/**
 * Lista rótulo/valor com divisórias (Celulares internos, Ramais mais usados).
 * `denso` = versão da lateral da home (13px); sem ele = página Ramais (14px).
 */
export function ContactListCard({
  titulo,
  itens,
  rodape,
  denso = false,
  vazio = 'Nada cadastrado ainda.',
  className,
}: {
  titulo: string;
  itens: ContatoItem[];
  rodape?: { href: string; label: string };
  denso?: boolean;
  vazio?: string;
  className?: string;
}) {
  const id = `lista-${titulo.toLowerCase().replace(/\W+/g, '-')}`;
  return (
    <section
      aria-labelledby={id}
      className={cn(
        'flex flex-col rounded-card border border-border bg-surface p-4 lg:gap-1.5 lg:p-5',
        className,
      )}
    >
      <CardTitle id={id}>{titulo}</CardTitle>
      {itens.length === 0 ? (
        <p className="py-2 text-[13px] text-muted">{vazio}</p>
      ) : (
        <ul>
          {itens.map((i) => (
            <li
              key={i.id}
              className={cn(
                'flex items-center justify-between gap-3 border-b border-border leading-[normal]',
                denso ? 'py-2 text-[13px]' : 'py-2.5 text-[14px] lg:py-[9px]',
              )}
            >
              <span
                className={cn('min-w-0 truncate text-text', !denso && 'font-medium lg:font-normal')}
              >
                {i.rotulo}
              </span>
              {i.telefone ? (
                <Phone
                  numero={i.valor}
                  className={cn(
                    'shrink-0 whitespace-nowrap',
                    denso ? 'font-semibold' : 'font-bold lg:font-semibold',
                  )}
                />
              ) : (
                <span className="shrink-0 font-semibold text-primary-ink">{i.valor}</span>
              )}
            </li>
          ))}
        </ul>
      )}
      {rodape ? (
        <Link
          href={rodape.href}
          className="pt-1.5 text-[13px] leading-[normal] font-semibold text-primary-ink hover:underline lg:pt-0"
        >
          {rodape.label} <span aria-hidden>→</span>
        </Link>
      ) : null}
    </section>
  );
}
