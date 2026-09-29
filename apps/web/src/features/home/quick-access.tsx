import type { ExternalLinkDTO } from '@intranet/shared';
import { FileCheck2, type LucideIcon, Phone, Stethoscope } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { SectionTitle } from '@/components/brand/decor';
import { IconTile } from '@/components/ui/icon-tile';
import { cn } from '@/lib/cn';
import { iconeDoLink } from '@/lib/icones';

interface Atalho {
  chave: string;
  titulo: string;
  resumo: string | null;
  Icone: LucideIcon;
  tone: 'accent' | 'primary';
  href: string | null;
  externo: boolean;
}

const INTERNOS: Atalho[] = [
  {
    chave: 'convenios',
    titulo: 'Convênios',
    resumo: 'Cobertura e autorização',
    Icone: FileCheck2,
    tone: 'primary',
    href: '/convenios',
    externo: false,
  },
  {
    chave: 'corpo-clinico',
    titulo: 'Corpo Clínico',
    resumo: 'Médicos e escalas',
    Icone: Stethoscope,
    tone: 'primary',
    href: '/corpo-clinico',
    externo: false,
  },
  {
    chave: 'ramais',
    titulo: 'Ramais e Contatos',
    resumo: 'Setores e celulares',
    Icone: Phone,
    tone: 'primary',
    href: '/ramais',
    externo: false,
  },
];

const linha =
  'group relative flex h-full items-center gap-3 overflow-hidden rounded-card border border-border bg-surface px-3.5 py-3 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-text/25 lg:gap-3.5 lg:px-4 lg:py-3.5';

function Destino({ a, children }: { a: Atalho; children: ReactNode }) {
  if (!a.href) {
    return (
      <span
        className={cn(linha, 'cursor-not-allowed opacity-55')}
        title="Link ainda não configurado no painel"
      >
        {children}
      </span>
    );
  }
  if (a.externo) {
    return (
      <a href={a.href} target="_blank" rel="noopener noreferrer" className={linha}>
        {children}
        <span className="sr-only"> (abre em nova aba)</span>
      </a>
    );
  }
  return (
    <Link href={a.href} className={linha}>
      {children}
    </Link>
  );
}

/** Atalhos: sistemas externos (verde-água) e páginas internas (azul), em linhas com ícone. */
export function QuickAccess({ links }: { links: ExternalLinkDTO[] }) {
  const atalhos: Atalho[] = [
    ...links.map((l) => ({
      chave: l.chave,
      titulo: l.tituloCurto,
      resumo: l.resumo,
      Icone: iconeDoLink(l.chave),
      tone: 'accent' as const,
      href: l.url || null,
      externo: true,
    })),
    ...INTERNOS,
  ];

  return (
    <section aria-labelledby="atalhos" className="flex flex-col gap-4">
      <SectionTitle indice="01" titulo="Atalhos" id="atalhos" />
      <ul className="grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-3">
        {atalhos.map((a, i) => (
          <li
            key={a.chave}
            className="animate-rise"
            style={{ animationDelay: `${120 + i * 45}ms` }}
          >
            <Destino a={a}>
              <IconTile tone={a.tone} className="size-9 lg:size-10">
                <a.Icone size={18} strokeWidth={1.8} />
              </IconTile>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-[13.5px] font-semibold text-text lg:text-[14.5px]">
                  {a.titulo}
                </span>
                {a.resumo ? (
                  <span className="hidden truncate text-[12px] text-muted lg:block">
                    {a.resumo}
                  </span>
                ) : null}
              </span>
              <span
                aria-hidden
                className="hidden text-[15px] text-muted transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-text lg:inline"
              >
                {a.externo ? '↗' : '→'}
              </span>
            </Destino>
          </li>
        ))}
      </ul>
    </section>
  );
}
