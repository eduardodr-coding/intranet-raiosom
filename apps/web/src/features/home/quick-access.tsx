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

const item =
  'group flex h-full items-center gap-3 rounded-card border border-border bg-surface px-4 py-3 transition-colors hover:border-primary/40 hover:bg-primary-soft/40';

function Destino({ a, children }: { a: Atalho; children: ReactNode }) {
  if (!a.href) {
    return (
      <span
        className={cn(item, 'cursor-not-allowed opacity-50')}
        title="Endereço ainda não configurado no painel"
      >
        {children}
      </span>
    );
  }
  if (a.externo) {
    return (
      <a href={a.href} target="_blank" rel="noopener noreferrer" className={item}>
        {children}
        <span className="sr-only"> (abre em nova aba)</span>
      </a>
    );
  }
  return (
    <Link href={a.href} className={item}>
      {children}
    </Link>
  );
}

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
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:gap-3">
        {atalhos.map((a) => (
          <li key={a.chave}>
            <Destino a={a}>
              <a.Icone
                size={18}
                strokeWidth={1.8}
                aria-hidden
                className="shrink-0 text-primary-ink"
              />
              <span className="min-w-0 flex-1 text-[14px] leading-tight font-medium text-text sm:truncate">
                {a.titulo}
              </span>
              {a.externo ? (
                <ArrowUpRight
                  size={14}
                  aria-hidden
                  className="hidden shrink-0 text-muted sm:block"
                />
              ) : null}
            </Destino>
          </li>
        ))}
      </ul>
    </section>
  );
}
