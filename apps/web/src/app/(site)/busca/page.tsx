import { formatDiasAtendimento, formatUnidades, UNIDADE_LABEL } from '@intranet/shared';
import { Search } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Container } from '@/components/layout/container';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { SearchForm } from '@/components/ui/field';
import { ConvenioCard } from '@/features/directory/convenio-card';
import { PostCard } from '@/features/feed/post-card';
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
    <section className="flex flex-col gap-3">
      <h2 className="text-[17px] font-bold text-text lg:text-[20px]">
        {titulo} <span className="text-[14px] font-medium text-muted">({total})</span>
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
    <Container className="max-w-[920px]">
      <h1 className="text-[24px] font-bold text-text lg:text-[30px]">Buscar na intranet</h1>
      <SearchForm
        id="busca-global"
        action="/busca"
        label="Buscar na intranet"
        placeholder="Publicações, convênios, médicos, ramais..."
        defaultValue={q}
      />

      {q.length < 2 ? (
        <p className="text-[14px] text-muted">
          Digite pelo menos 2 letras. A busca ignora acentos.
        </p>
      ) : total === 0 ? (
        <EmptyState
          icone={<Search size={22} aria-hidden />}
          titulo={`Nada encontrado para "${q}"`}
          descricao="Confira a grafia ou tente um termo mais curto, como o nome do convênio ou do setor."
        />
      ) : (
        <>
          <p className="text-[14px] text-muted" role="status">
            {total} {total === 1 ? 'resultado' : 'resultados'} para &ldquo;{q}&rdquo;
          </p>
          <Grupo titulo="Ramais" total={r.ramais.length}>
            <ul className="overflow-hidden rounded-card border border-border bg-surface">
              {r.ramais.map((ramal) => (
                <li
                  key={ramal.id}
                  className="flex items-center justify-between border-b border-border px-4 py-3 last:border-b-0 lg:px-5"
                >
                  <span className="text-[14px] font-medium text-text">
                    {ramal.setor}{' '}
                    <span className="text-muted">· {UNIDADE_LABEL[ramal.unidade]}</span>
                  </span>
                  <span className="text-[15px] font-bold text-primary-ink">{ramal.numero}</span>
                </li>
              ))}
            </ul>
          </Grupo>
          <Grupo titulo="Convênios" total={r.convenios.length}>
            <div className="grid gap-4 lg:grid-cols-2">
              {r.convenios.map((c) => (
                <ConvenioCard key={c.id} c={c} />
              ))}
            </div>
          </Grupo>
          <Grupo titulo="Corpo Clínico" total={r.medicos.length}>
            <ul className="overflow-hidden rounded-card border border-border bg-surface">
              {r.medicos.map((m) => (
                <li
                  key={m.id}
                  className="flex flex-col gap-1 border-b border-border px-4 py-3 last:border-b-0 lg:px-5"
                >
                  <span className="flex items-center gap-2">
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
            <div className="flex flex-col gap-4">
              {r.posts.map((p) => (
                <PostCard key={p.id} post={p} logado={!!user} />
              ))}
            </div>
          </Grupo>
        </>
      )}
    </Container>
  );
}
