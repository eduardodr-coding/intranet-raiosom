import type { ExternalLinkDTO } from '@intranet/shared';
import { ArrowUpRight, FileCheck2, type LucideIcon, Phone, Stethoscope } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { cartao, SectionTitle } from '@/components/ui/card';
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

type Variante = 'grade' | 'lista';

// Grade (celular): ícone sobre o nome, 3 colunas sem cortar "Não Conformidade", alinhado ao
// topo para os ícones da mesma linha ficarem na mesma altura. sm+: em linha.
const ITEM: Record<Variante, string> = {
  grade:
    'group relative flex h-full flex-col items-center justify-start gap-2 rounded-card border border-border bg-surface px-2 pt-4 pb-3 text-center shadow-card sm:flex-row sm:items-center sm:gap-3 sm:px-4 sm:py-3 sm:text-left',
  // Lista compacta (coluna esquerda e faixa do lg): ícone + nome.
  lista:
    'group flex items-center gap-3 rounded-control px-2.5 py-2 text-[13.5px] font-medium text-text transition-colors',
};
const ATIVO: Record<Variante, string> = {
  grade: 'elevar hover:border-primary/40',
  lista: 'hover:bg-primary-soft/60 hover:text-primary-ink',
};

function Destino({
  a,
  variante,
  children,
}: {
  a: Atalho;
  variante: Variante;
  children: ReactNode;
}) {
  const classe = ITEM[variante];
  if (!a.href) {
    return (
      <span
        aria-disabled="true"
        className={cn(classe, 'cursor-not-allowed opacity-50')}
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
        className={cn(classe, ATIVO[variante])}
      >
        {children}
        <span className="sr-only"> (abre em nova aba)</span>
      </a>
    );
  }
  return (
    <Link href={a.href} data-atalho={a.chave} className={cn(classe, ATIVO[variante])}>
      {children}
    </Link>
  );
}

/**
 * 6 sistemas + 3 páginas = 9 atalhos. Grade 3×3 no celular (nenhum fica sozinho); lista
 * compacta na coluna esquerda (xl) e em 3 colunas na faixa do topo (lg).
 */
export function QuickAccess({
  links,
  variante = 'grade',
  id = 'atalhos',
  className,
  listaClassName,
}: {
  links: ExternalLinkDTO[];
  variante?: Variante;
  /** Único por página quando há mais de uma instância (uma por faixa de largura). */
  id?: string;
  className?: string;
  listaClassName?: string;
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

  if (variante === 'lista') {
    return (
      <section aria-labelledby={id} className={cn(cartao, 'flex flex-col py-2', className)}>
        <h2 id={id} className="px-4 pt-1.5 pb-1.5 font-titulo text-[16px] font-bold text-text">
          Acesso rápido
        </h2>
        <ul className={cn('flex flex-col px-1.5', listaClassName)}>
          {atalhos.map((a) => (
            <li key={a.chave}>
              <Destino a={a} variante="lista">
                <a.Icone
                  size={17}
                  strokeWidth={1.8}
                  aria-hidden
                  className="shrink-0 text-primary-ink"
                />
                <span className="min-w-0 flex-1 leading-snug">{a.titulo}</span>
                {a.externo ? (
                  <ArrowUpRight
                    size={13}
                    aria-hidden
                    className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                ) : null}
              </Destino>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <section aria-labelledby={id} className={cn('flex flex-col gap-3', className)}>
      <SectionTitle titulo="Acesso rápido" id={id} />
      <ul className="grid grid-cols-3 gap-2 lg:gap-3">
        {atalhos.map((a) => (
          <li key={a.chave}>
            <Destino a={a} variante="grade">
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
