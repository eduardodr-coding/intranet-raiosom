import { ArrowRight, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { cartao, PanelHeader } from '@/components/ui/card';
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

/** Lista no formato de catálogo telefônico: rótulo ........ número (tabular). */
export function ContactListCard({
  titulo,
  apoio,
  itens,
  rodape,
  vazio = 'Nada cadastrado ainda.',
  IconeVazio,
  cadastrar,
  className,
}: {
  titulo: string;
  apoio?: string;
  itens: ContatoItem[];
  rodape?: { href: string; label: string };
  vazio?: string;
  /** Ícone do estado vazio. */
  IconeVazio?: LucideIcon;
  /** Atalho para o painel no estado vazio, só para quem pode cadastrar. */
  cadastrar?: { href: string; label: string } | undefined;
  className?: string;
}) {
  const id = `lista-${titulo.toLowerCase().replace(/\W+/g, '-')}`;
  return (
    <section aria-labelledby={id} className={cn(cartao, 'flex flex-col', className)}>
      <PanelHeader
        titulo={titulo}
        id={id}
        apoio={apoio ?? (itens.length ? String(itens.length) : undefined)}
      />
      {itens.length === 0 ? (
        <p className="flex items-center gap-3 px-4 py-4 text-[13px] text-muted lg:px-5">
          {IconeVazio ? (
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-ink">
              <IconeVazio size={17} aria-hidden />
            </span>
          ) : null}
          <span className="flex flex-col gap-0.5">
            {vazio}
            {cadastrar ? (
              <Link
                href={cadastrar.href}
                className="self-start font-semibold text-primary-ink hover:underline"
              >
                {cadastrar.label}
              </Link>
            ) : null}
          </span>
        </p>
      ) : (
        <ul className="px-4 py-2 lg:px-5">
          {itens.map((i) => (
            <li key={i.id} className="flex items-baseline gap-2 py-[7px] text-[13.5px]">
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
                  className="shrink-0 text-[12.5px] font-medium whitespace-nowrap tabular-nums"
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
          <ArrowRight
            size={16}
            aria-hidden
            className="transition-transform group-hover:translate-x-1"
          />
        </Link>
      ) : null}
    </section>
  );
}
