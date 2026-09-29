import { formatUnidades } from '@intranet/shared';
import { Stethoscope } from 'lucide-react';
import { Container } from '@/components/layout/container';
import { Avatar } from '@/components/ui/avatar';
import { ButtonLink } from '@/components/ui/button';
import { ChipLink, ChipRow } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { SearchForm } from '@/components/ui/field';
import { PageHeader } from '@/components/ui/page-header';
import { WeekStrip } from '@/features/directory/week-strip';
import { getEspecialidades, getMedicos } from '@/lib/data';
import { comParams, textoParam } from '@/lib/url';

export const metadata = { title: 'Corpo Clínico' };

export default async function CorpoClinico({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = textoParam(sp.q);
  const especialidades = await getEspecialidades();
  const esp = especialidades.find((e) => e === sp.especialidade);
  const medicos = await getMedicos({ especialidade: esp, q });

  return (
    <>
      <PageHeader
        titulo="Corpo Clínico"
        descricao="Médicos, especialidades e os dias em que cada um atende, por unidade."
        descricaoCurta="Médicos e dias de atendimento."
        lateral={`${medicos.length} ${medicos.length === 1 ? 'médico' : 'médicos'}`}
      />
      <Container>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <SearchForm
            action="/corpo-clinico"
            label="Buscar médico ou especialidade"
            placeholder="Buscar médico ou especialidade"
            defaultValue={q}
            hidden={{ especialidade: esp }}
            className="lg:w-[360px]"
          />
          {especialidades.length > 0 ? (
            <ChipRow aria-label="Filtrar por especialidade" className="self-start">
              <ChipLink href={comParams('/corpo-clinico', { q })} ativo={!esp}>
                Todas
              </ChipLink>
              {especialidades.map((e) => (
                <ChipLink
                  key={e}
                  href={comParams('/corpo-clinico', { especialidade: e, q })}
                  ativo={esp === e}
                >
                  {e}
                </ChipLink>
              ))}
            </ChipRow>
          ) : null}
        </div>

        {medicos.length === 0 ? (
          <EmptyState
            icone={<Stethoscope size={22} aria-hidden />}
            titulo={q || esp ? 'Nenhum médico com esse filtro' : 'Nenhum médico cadastrado'}
            descricao={
              q || esp
                ? 'Confira a grafia ou limpe os filtros.'
                : 'O corpo clínico cadastrado no painel aparece aqui.'
            }
            acao={
              q || esp ? (
                <ButtonLink href="/corpo-clinico" variant="outline" size="sm">
                  Limpar filtros
                </ButtonLink>
              ) : null
            }
          />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5 xl:grid-cols-4">
            {medicos.map((m, i) => (
              <li
                key={m.id}
                className="group relative flex animate-rise flex-col overflow-hidden rounded-card border border-border bg-surface transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-24px_rgb(0_0_0/0.45)]"
                style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}
              >
                {/* faixa de crachá */}
                <div className="relative h-16 overflow-hidden bg-rail">
                  <div aria-hidden className="absolute inset-0 bg-film-grid" />
                  <span className="absolute top-3 right-3.5 font-mono text-[10px] tracking-[0.14em] text-accent uppercase">
                    {m.especialidade}
                  </span>
                </div>
                <div className="relative -mt-8 flex flex-1 flex-col gap-3 px-5 pb-5">
                  <Avatar
                    nome={m.nome}
                    size={60}
                    className="ring-4 ring-surface transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="flex flex-col gap-1">
                    <h2 className="font-display text-[17px] leading-tight font-semibold text-text">
                      {m.nome}
                    </h2>
                    <p className="font-mono text-[11.5px] text-muted">{m.crm}</p>
                  </div>
                  <p className="text-[13px] text-text">{formatUnidades(m.unidades)}</p>
                  <WeekStrip dias={m.diasAtendimento} className="mt-auto" />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Container>
    </>
  );
}
