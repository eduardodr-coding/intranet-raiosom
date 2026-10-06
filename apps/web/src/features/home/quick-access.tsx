import type { ExternalLinkDTO } from '@intranet/shared';
import { ArrowUpRight, FileCheck2, Phone, Stethoscope } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { SectionTitle } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { type IconeLink, iconeDoLink } from '@/lib/icones';

interface Atalho {
  chave: string;
  titulo: string;
  Icone: IconeLink;
  href: string | null;
  externo: boolean;
}

const INTERNOS: Atalho[] = [
  {
    chave: 'convenios',
    titulo: 'Convênios',
    Icone: FileCheck2,
    href: '/convenios',
    externo: false,
  },
  {
    chave: 'corpo-clinico',
    titulo: 'Corpo Clínico',
    Icone: Stethoscope,
    href: '/corpo-clinico',
    externo: false,
  },
  { chave: 'ramais', titulo: 'Ramais', Icone: Phone, href: '/ramais', externo: false },
];

// Ícone sobre o nome, 3 colunas sem cortar "Não Conformidade"; sm+: ícone ao lado do nome.
const ITEM =
  'group relative flex h-full flex-col items-center justify-start gap-2 rounded-card border border-border bg-surface px-2 pt-4 pb-3 text-center shadow-card transition-colors active:scale-[0.98] sm:flex-row sm:items-center sm:gap-3 sm:px-4 sm:py-3 sm:text-left';

function Destino({ a, children }: { a: Atalho; children: ReactNode }) {
  if (!a.href) {
    return (
      <span
        aria-disabled="true"
        className={cn(ITEM, 'cursor-not-allowed opacity-50')}
        title="Endereço ainda não configurado no painel"
      >
        {children}
        <span className="sr-only"> (endereço ainda não configurado)</span>
      </span>
    );
  }
  const ativo = cn(ITEM, 'elevar hover:border-primary/40');
  if (a.externo) {
    return (
      <a
        href={a.href}
        target="_blank"
        rel="noopener noreferrer"
        data-atalho={a.chave}
        className={ativo}
      >
        {children}
        <span className="sr-only"> (abre em nova aba)</span>
      </a>
    );
  }
  return (
    <Link href={a.href} data-atalho={a.chave} className={ativo}>
      {children}
    </Link>
  );
}

/**
 * Acesso rápido do celular e tablet: 6 sistemas + 3 páginas = grade 3×3 (nenhum fica
 * sozinho). No desktop os mesmos destinos ficam na barra lateral.
 */
export function QuickAccess({
  links,
  id = 'atalhos',
  className,
}: {
  links: ExternalLinkDTO[];
  id?: string;
  className?: string;
}) {
  const atalhos: Atalho[] = [
    ...links.map((l) => ({
      chave: l.chave,
      titulo: l.tituloCurto,
      Icone: iconeDoLink(l.chave),
      href: l.url || null,
      externo: true,
    })),
    ...INTERNOS,
  ];

  return (
    <section aria-labelledby={id} className={cn('flex flex-col gap-3', className)}>
      <SectionTitle titulo="Acesso rápido" id={id} />
      <ul className="grid grid-cols-3 gap-2 sm:gap-3">
        {atalhos.map((a) => (
          <li key={a.chave}>
            <Destino a={a}>
              <a.Icone
                size={20}
                strokeWidth={1.8}
                aria-hidden
                className="shrink-0 text-primary-ink sm:size-[18px]"
              />
              <span className="min-w-0 text-[13px] leading-tight font-medium text-balance text-text sm:flex-1 sm:text-[14px]">
                {a.titulo}
              </span>
              {a.externo ? (
                <ArrowUpRight
                  size={14}
                  aria-hidden
                  className="absolute top-2 right-2 shrink-0 text-muted sm:static"
                />
              ) : null}
            </Destino>
          </li>
        ))}
      </ul>
    </section>
  );
}
