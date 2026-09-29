import { formatDiasAtendimento, formatUnidades, UNIDADE_LABEL } from '@intranet/shared';
import { Search } from 'lucide-react';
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
import { buscar } from '@/lib/data';
import { getSession } from '@/lib/session';
import { textoParam } from '@/lib/url';

export const metadata = { title: 'Busca' };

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
    <section className="flex animate-rise flex-col gap-3">
      <h2 className="flex items-baseline gap-2 font-display text-[19px] font-semibold text-text">
        {titulo}
        <span className="font-mono text-[12px] font-normal text-muted">
          {String(total).padStart(2, '0')}
        </span>
      </h2>
      {children}
    </section>
  );
}

export default async function Busca({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const q = textoParam((await searchParams).q) ?? '';
  const user = await getSession();
  const r = await buscar(q, user?.username ?? null);
  const total = r.posts.length + r.convenios.length + r.medicos.length + r.ramais.length;

  return (
    <>
      <PageHeader
        titulo="Busca"
        descricao="Publicações, convênios, médicos e ramais. A busca ignora acentos."
      />
      <Container className="max-w-[960px]">
        <SearchForm
          id="busca-global"
          action="/busca"
          label="Buscar na intranet"
          placeholder="O que você procura?"
          defaultValue={q}
        />

        {q.length < 2 ? (
          <p className="text-[14px] text-muted">Digite pelo menos 2 letras.</p>
        ) : total === 0 ? (
          <EmptyState
            icone={<Search size={22} aria-hidden />}
            titulo={`Nada encontrado para “${q}”`}
            descricao="Confira a grafia ou tente um termo mais curto, como o nome do convênio ou do setor."
          />
        ) : (
          <>
            <p className="font-mono text-[12px] text-muted" role="status">
              {total} {total === 1 ? 'resultado' : 'resultados'} para “{q}”
            </p>
            <Grupo titulo="Ramais" total={r.ramais.length}>
              <ul className="rounded-card border border-border bg-surface px-4 py-1 lg:px-5">
                {r.ramais.map((ramal) => (
                  <li
                    key={ramal.id}
                    className="flex items-baseline gap-2 border-b border-border/70 py-3 last:border-b-0"
                  >
                    <span className="text-[14.5px] font-medium text-text">{ramal.setor}</span>
                    <span className="font-mono text-[10px] tracking-[0.1em] text-muted uppercase">
                      {UNIDADE_LABEL[ramal.unidade]}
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
              <ul className="divide-y divide-border rounded-card border border-border bg-surface">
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
                  <PostCard key={p.id} post={p} logado={!!user} indice={i} />
                ))}
              </Timeline>
            </Grupo>
          </>
        )}
      </Container>
    </>
  );
}
