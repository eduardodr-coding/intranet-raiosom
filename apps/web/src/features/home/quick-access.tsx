import type { ExternalLinkDTO } from '@intranet/shared';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { IconTile } from '@/components/ui/icon-tile';
import { cn } from '@/lib/cn';

interface Atalho {
  chave: string;
  sigla: string;
  titulo: string;
  tituloCurto: string;
  resumo: string | null;
  tone: 'accent' | 'primary';
  href: string | null;
  externo: boolean;
}

// Páginas internas no fim da grade, como no Figma.
const INTERNOS: Atalho[] = [
  {
    chave: 'convenios',
    sigla: 'CV',
    titulo: 'Convênios',
    tituloCurto: 'Convênios',
    resumo: null,
    tone: 'primary',
    href: '/convenios',
    externo: false,
  },
  {
    chave: 'corpo-clinico',
    sigla: 'CC',
    titulo: 'Corpo Clínico',
    tituloCurto: 'Corpo Clínico',
    resumo: 'Médicos',
    tone: 'primary',
    href: '/corpo-clinico',
    externo: false,
  },
  {
    chave: 'ramais',
    sigla: 'RC',
    titulo: 'Ramais e Contatos',
    tituloCurto: 'Ramais',
    resumo: null,
    tone: 'primary',
    href: '/ramais',
    externo: false,
  },
];

function AtalhoLink({
  a,
  className,
  children,
}: {
  a: Atalho;
  className: string;
  children: ReactNode;
}) {
  if (!a.href) {
    return (
      <span
        className={cn(className, 'cursor-not-allowed opacity-60')}
        title="Link ainda não configurado no painel"
      >
        {children}
      </span>
    );
  }
  if (a.externo) {
    return (
      <a href={a.href} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
        <span className="sr-only"> (abre em nova aba)</span>
      </a>
    );
  }
  return (
    <Link href={a.href} className={className}>
      {children}
    </Link>
  );
}

export function QuickAccess({ links }: { links: ExternalLinkDTO[] }) {
  const atalhos: Atalho[] = [
    ...links.map((l) => ({
      chave: l.chave,
      sigla: l.icone ?? l.titulo.slice(0, 2).toUpperCase(),
      titulo: l.tituloCurto,
      tituloCurto: l.tituloCurto,
      resumo: l.resumo,
      tone: 'accent' as const,
      href: l.url || null,
      externo: true,
    })),
    ...INTERNOS,
  ];

  return (
    <section aria-labelledby="acesso-rapido" className="flex flex-col gap-3 lg:gap-3.5">
      <h2 id="acesso-rapido" className="text-[17px] font-bold text-text lg:text-[20px]">
        Acesso rápido
      </h2>

      {/* Mobile: blocos compactos 4 por linha */}
      <ul className="grid grid-cols-4 gap-x-2 gap-y-3.5 lg:hidden">
        {atalhos.map((a) => (
          <li key={a.chave}>
            <AtalhoLink a={a} className="flex flex-col items-center gap-1.5">
              <IconTile
                sigla={a.sigla}
                tone={a.tone}
                className="size-[52px] rounded-[15px] text-[17px]"
              />
              <span className="line-clamp-2 w-full text-center text-[11px] leading-[normal] font-medium break-words text-text">
                {a.tituloCurto}
              </span>
            </AtalhoLink>
          </li>
        ))}
      </ul>

      {/* Desktop: cards 202px, 4 por linha */}
      <ul className="hidden grid-cols-4 gap-4 lg:grid">
        {atalhos.map((a) => (
          <li key={a.chave}>
            <AtalhoLink
              a={a}
              className="flex h-full flex-col items-start gap-3 rounded-card border border-border bg-surface p-[18px] transition-colors hover:border-primary"
            >
              <IconTile
                sigla={a.sigla}
                tone={a.tone}
                className="size-11 rounded-card text-[14px]"
              />
              <span className="flex flex-col gap-[3px] leading-[normal]">
                <span className="text-[15px] font-semibold text-text">{a.titulo}</span>
                {a.resumo ? <span className="text-[12px] text-muted">{a.resumo}</span> : null}
              </span>
            </AtalhoLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
