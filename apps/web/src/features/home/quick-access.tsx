import type { ExternalLinkDTO } from '@intranet/shared';
import { ArrowUpRight, FileCheck2, type LucideIcon, Phone, Stethoscope } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { SectionTitle } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { iconeDoLink } from '@/lib/icones';

interface Atalho {
  chave: string;
  titulo: string;
  Icone: LucideIcon;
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

// Celular: ícone sobre o nome (3 colunas sem cortar "Não Conformidade"), alinhado ao topo
// para os ícones da mesma linha ficarem na mesma altura. sm+: em linha.
const item =
  'group relative flex h-full flex-col items-center justify-start gap-2 rounded-card border border-border bg-surface px-2 pt-4 pb-3 text-center transition-colors sm:flex-row sm:items-center sm:gap-3 sm:px-4 sm:py-3 sm:text-left';
const ativo = 'hover:border-primary/40 hover:bg-primary-soft/40';

function Destino({ a, children }: { a: Atalho; children: ReactNode }) {
  if (!a.href) {
    return (
      <span
        aria-disabled="true"
        className={cn(item, 'cursor-not-allowed opacity-50')}
        title="Endereço ainda não configurado no painel"
      >
        {children}
        <span className="sr-only"> (endereço ainda não configurado)</span>
      </span>
    );
  }
  if (a.externo) {
    return (
      <a
        href={a.href}
        target="_blank"
        rel="noopener noreferrer"
        data-atalho={a.chave}
        className={cn(item, ativo)}
      >
        {children}
        <span className="sr-only"> (abre em nova aba)</span>
      </a>
    );
  }
  return (
    <Link href={a.href} data-atalho={a.chave} className={cn(item, ativo)}>
      {children}
    </Link>
  );
}

/** 6 sistemas + 3 páginas = 9 atalhos: grade 3×3 em todas as larguras (nenhum fica sozinho). */
export function QuickAccess({ links }: { links: ExternalLinkDTO[] }) {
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
    <section aria-labelledby="atalhos" className="flex flex-col gap-3">
      <SectionTitle titulo="Acesso rápido" id="atalhos" />
      <ul className="grid grid-cols-3 gap-2 lg:gap-3">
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
