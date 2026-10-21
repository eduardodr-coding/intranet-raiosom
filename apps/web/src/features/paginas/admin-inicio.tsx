import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/page-header';
import { ICONE_SECAO } from '@/features/admin/icones';
import type { SecaoAdmin } from '@/features/admin/sections';

/** Início do painel (o mesmo no modo servidor e no site em páginas prontas). */
export function AdminInicioPagina({
  secoes,
  resumo,
}: {
  secoes: SecaoAdmin[];
  resumo: Record<string, string>;
}) {
  return (
    <>
      <PageHeader
        titulo="Administração"
        descricao="Os cadastros que a clínica inteira consulta. Toda alteração fica registrada na auditoria."
      />
      <ul className="grid gap-3 md:grid-cols-2">
        {secoes.map((s) => {
          const Icone = ICONE_SECAO[s.slug];
          return (
            <li key={s.slug}>
              <Link
                href={`/admin/${s.slug}`}
                className="group flex h-full elevar items-start gap-4 rounded-card border border-border bg-surface p-4 shadow-card hover:border-primary/40 lg:p-5"
              >
                {Icone ? (
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary-ink">
                    <Icone size={19} strokeWidth={1.8} aria-hidden />
                  </span>
                ) : null}
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="font-titulo text-[15.5px] font-bold text-text">{s.label}</span>
                    {resumo[s.slug] ? (
                      <span className="text-[12.5px] font-medium text-muted tabular-nums">
                        {resumo[s.slug]}
                      </span>
                    ) : null}
                  </span>
                  <span className="text-[13px] leading-snug text-muted">{s.descricao}</span>
                </span>
                <ChevronRight
                  size={17}
                  aria-hidden
                  className="mt-2.5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
