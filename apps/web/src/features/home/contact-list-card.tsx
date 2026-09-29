import Link from 'next/link';
import { PanelHeader } from '@/components/ui/card';
import { CopyNumber } from '@/components/ui/copy-number';
import { Phone } from '@/components/ui/phone';
import { cn } from '@/lib/cn';

export interface ContatoItem {
  id: string;
  rotulo: string;
  valor: string;
  /** Telefone vira link tel:; ramal copia ao clicar. */
  telefone?: boolean;
  detalhe?: string;
}

/** Lista no formato de catálogo telefônico: rótulo ........ número (mono). */
export function ContactListCard({
  titulo,
  apoio,
  itens,
  rodape,
  vazio = 'Nada cadastrado ainda.',
  className,
}: {
  titulo: string;
  apoio?: string;
  itens: ContatoItem[];
  rodape?: { href: string; label: string };
  vazio?: string;
  className?: string;
}) {
  const id = `lista-${titulo.toLowerCase().replace(/\W+/g, '-')}`;
  return (
    <section
      aria-labelledby={id}
      className={cn('flex flex-col rounded-card border border-border bg-surface', className)}
    >
      <PanelHeader
        titulo={titulo}
        id={id}
        apoio={apoio ?? (itens.length ? String(itens.length).padStart(2, '0') : undefined)}
      />
      {itens.length === 0 ? (
        <p className="px-4 py-5 text-[13px] text-muted lg:px-5">{vazio}</p>
      ) : (
        <ul className="px-4 py-2 lg:px-5">
          {itens.map((i, n) => (
            <li
              key={i.id}
              className="flex animate-rise items-baseline gap-2 py-[7px] text-[13.5px]"
              style={{ animationDelay: `${n * 40}ms` }}
            >
              <span className="min-w-0 truncate text-text">
                {i.rotulo}
                {i.detalhe ? (
                  <span className="ml-1.5 text-[12px] text-muted">{i.detalhe}</span>
                ) : null}
              </span>
              <span aria-hidden className="leader" />
              {i.telefone ? (
                <Phone
                  numero={i.valor}
                  className="shrink-0 font-mono text-[12.5px] font-medium whitespace-nowrap tabular-nums"
                />
              ) : (
                <CopyNumber numero={i.valor} className="shrink-0 text-[14px]" />
              )}
            </li>
          ))}
        </ul>
      )}
      {rodape ? (
        <Link
          href={rodape.href}
          className="group mt-auto flex items-center justify-between border-t border-border px-4 py-3 text-[13px] font-medium text-muted transition-colors hover:text-text lg:px-5"
        >
          {rodape.label}
          <span aria-hidden className="transition-transform group-hover:translate-x-1">
            →
          </span>
        </Link>
      ) : null}
    </section>
  );
}
