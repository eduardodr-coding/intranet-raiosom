import {
  formatData,
  formatHora,
  formatDiasAtendimento,
  formatUnidades,
  type SearchResultsDTO,
  UNIDADE_LABEL,
} from '@intranet/shared';
import { ArrowUpRight, CalendarDays, ChevronRight, Search } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Container } from '@/components/layout/container';
import { Badge } from '@/components/ui/badge';
import { CopyNumber } from '@/components/ui/copy-number';
import { EmptyState } from '@/components/ui/empty-state';
import { SearchForm } from '@/components/ui/field';
import { PageHeader } from '@/components/ui/page-header';
import { ConvenioList } from '@/features/directory/convenio-row';
import { PostCard, Timeline } from '@/features/feed/post-card';
import { iconeDoLink } from '@/lib/icones';

function Grupo({
  titulo,
  total,
  children,
}: {
  titulo: string;
  total: number;
  children: ReactNode;
}) {
  if (total === 0) return null;
  return (
    <section className="flex animate-entrar flex-col gap-3">
      <h2 className="flex items-center gap-2 font-titulo text-[17px] font-bold text-text">
        {titulo}
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary-soft px-1.5 font-sans text-[11.5px] font-semibold text-primary-ink tabular-nums">
          {total}
        </span>
      </h2>
      {children}
    </section>
  );
}

/** Página Busca (a mesma no modo servidor e no site em páginas prontas). */
export function BuscaPagina({ q, r, logado }: { q: string; r: SearchResultsDTO; logado: boolean }) {
  const total =
    r.paginas.length +
    r.sistemas.length +
    r.posts.length +
    r.convenios.length +
    r.medicos.length +
    r.ramais.length +
    r.celulares.length +
    r.sobreaviso.length +
    r.eventos.length;

  return (
    <Container className="max-w-[920px]">
      <PageHeader
        titulo={q.length >= 2 ? `Resultados para “${q}”` : 'Buscar na intranet'}
        descricao="Sistemas, publicações, convênios, médicos e ramais. A busca ignora acentos."
      />
      <SearchForm
        id="busca-global"
        action="/busca"
        label="Buscar na intranet"
        placeholder="O que você procura?"
        defaultValue={q}
      />

      {q.length < 2 ? (
        <EmptyState
          icone={<Search size={20} aria-hidden />}
          titulo="O que você procura?"
          descricao="Digite pelo menos 2 letras: o nome de um setor, um ramal, um convênio, um médico ou um sistema."
        />
      ) : total === 0 ? (
        <EmptyState
          icone={<Search size={22} aria-hidden />}
          titulo={`Nada encontrado para “${q}”`}
          descricao="Confira a grafia ou tente um termo mais curto, como o nome do convênio ou do setor."
        />
      ) : (
        <>
          <p className="-mt-1 text-[13px] font-medium text-muted tabular-nums" role="status">
            {total} {total === 1 ? 'resultado encontrado' : 'resultados encontrados'}
          </p>
          <Grupo titulo="Páginas" total={r.paginas.length}>
            <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface shadow-card">
              {r.paginas.map((pg) => (
                <li key={pg.href}>
                  <Link
                    href={pg.href}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-primary-soft/40 lg:px-5"
                  >
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-[15px] font-semibold text-text">{pg.titulo}</span>
                      <span className="text-[13px] text-muted">{pg.descricao}</span>
                    </span>
                    <ChevronRight size={16} aria-hidden className="shrink-0 text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          </Grupo>
          <Grupo titulo="Sobreaviso agora" total={r.sobreaviso.length}>
            <ul className="rounded-card border border-border bg-surface px-4 py-1 shadow-card lg:px-5">
              {r.sobreaviso.map((sv) => (
                <li
                  key={sv.id}
                  className="flex items-baseline gap-2 border-b border-border/70 py-3 last:border-b-0"
                >
                  <span className="text-[14.5px] font-medium text-text">{sv.nome}</span>
                  {sv.rotulo ? <span className="text-[12px] text-muted">{sv.rotulo}</span> : null}
                  <span aria-hidden className="leader" />
                  <CopyNumber numero={sv.telefone} className="text-[16px]" />
                </li>
              ))}
            </ul>
          </Grupo>
          <Grupo titulo="Celulares internos" total={r.celulares.length}>
            <ul className="rounded-card border border-border bg-surface px-4 py-1 shadow-card lg:px-5">
              {r.celulares.map((c) => (
                <li
                  key={c.id}
                  className="flex items-baseline gap-2 border-b border-border/70 py-3 last:border-b-0"
                >
                  <span className="text-[14.5px] font-medium text-text">{c.descricao}</span>
                  <span aria-hidden className="leader" />
                  <CopyNumber numero={c.numero} className="text-[16px]" />
                </li>
              ))}
            </ul>
          </Grupo>
          <Grupo titulo="Agenda" total={r.eventos.length}>
            <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface shadow-card">
              {r.eventos.map((e) => (
                <li key={e.id} className="flex items-center gap-3 px-4 py-3 lg:px-5">
                  <CalendarDays size={18} aria-hidden className="shrink-0 text-primary-ink" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-[15px] font-semibold text-text">{e.titulo}</span>
                    <span className="text-[13px] text-muted">
                      {formatData(e.dataHora)} às {formatHora(e.dataHora)}
                      {e.local ? ` · ${e.local}` : ''}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </Grupo>
          <Grupo titulo="Sistemas" total={r.sistemas.length}>
            <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface shadow-card">
              {r.sistemas.map((s) => {
                const Icone = iconeDoLink(s.chave);
                return (
                  <li key={s.chave}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-primary-soft/40 lg:px-5"
                    >
                      <Icone size={18} strokeWidth={1.8} aria-hidden className="text-primary-ink" />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-[15px] font-semibold text-text">{s.titulo}</span>
                        {s.resumo ? (
                          <span className="text-[13px] text-muted">{s.resumo}</span>
                        ) : null}
                      </span>
                      <ArrowUpRight size={16} aria-hidden className="shrink-0 text-muted" />
                      <span className="sr-only"> (abre em nova aba)</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </Grupo>
          <Grupo titulo="Ramais" total={r.ramais.length}>
            <ul className="rounded-card border border-border bg-surface px-4 py-1 shadow-card lg:px-5">
              {r.ramais.map((ramal) => (
                <li
                  key={ramal.id}
                  className="flex items-baseline gap-2 border-b border-border/70 py-3 last:border-b-0"
                >
                  <span className="text-[14.5px] font-medium text-text">{ramal.descricao}</span>
                  <span className="text-[12px] text-muted">
                    {[ramal.local, UNIDADE_LABEL[ramal.unidade]]
                      .filter((t, i, a) => t && a.indexOf(t) === i)
                      .join(' · ')}
                  </span>
                  <span aria-hidden className="leader" />
                  <CopyNumber numero={ramal.numero} className="text-[16px]" />
                </li>
              ))}
            </ul>
          </Grupo>
          <Grupo titulo="Convênios" total={r.convenios.length}>
            <ConvenioList convenios={r.convenios} />
          </Grupo>
          <Grupo titulo="Corpo Clínico" total={r.medicos.length}>
            <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface shadow-card">
              {r.medicos.map((m) => (
                <li key={m.id} className="flex flex-col gap-1.5 px-4 py-3 lg:px-5">
                  <span className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/corpo-clinico?q=${encodeURIComponent(m.nome)}`}
                      className="text-[15px] font-semibold text-text hover:underline"
                    >
                      {m.nome}
                    </Link>
                    <Badge>{m.especialidade}</Badge>
                  </span>
                  <span className="text-[13px] text-muted">
                    {formatUnidades(m.unidades)} · {formatDiasAtendimento(m.diasAtendimento)}
                  </span>
                </li>
              ))}
            </ul>
          </Grupo>
          <Grupo titulo="Publicações" total={r.posts.length}>
            <Timeline>
              {r.posts.map((p, i) => (
                <PostCard key={p.id} post={p} logado={logado} indice={i} />
              ))}
            </Timeline>
          </Grupo>
        </>
      )}
    </Container>
  );
}
