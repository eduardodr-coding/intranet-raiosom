import { formatDiasAtendimento, formatUnidades } from '@intranet/shared';
import { Stethoscope } from 'lucide-react';
import { Container } from '@/components/layout/container';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { ChipLink, ChipRow } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { SearchForm } from '@/components/ui/field';
import { PageHeader } from '@/components/ui/page-header';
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
    <Container>
      <PageHeader
        titulo="Corpo Clínico"
        descricao="Médicos, especialidades e dias de atendimento por unidade."
        descricaoCurta="Médicos, especialidades e dias de atendimento."
        lateral={`${medicos.length} ${medicos.length === 1 ? 'médico' : 'médicos'}`}
      />

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-3">
        <SearchForm
          action="/corpo-clinico"
          label="Buscar médico ou especialidade"
          placeholder="Buscar médico ou especialidade"
          defaultValue={q}
          hidden={{ especialidade: esp }}
          className="lg:w-[360px]"
        />
        <ChipRow aria-label="Filtrar por especialidade">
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
      </div>

      {medicos.length === 0 ? (
        <EmptyState
          icone={<Stethoscope size={22} aria-hidden />}
          titulo={q || esp ? 'Nenhum médico encontrado' : 'Nenhum médico cadastrado'}
          descricao={
            q || esp
              ? 'Confira a grafia ou limpe os filtros.'
              : 'O corpo clínico cadastrado no painel aparece aqui.'
          }
          acao={
            q || esp ? (
              <ButtonLink href="/corpo-clinico" variant="soft">
                Limpar filtros
              </ButtonLink>
            ) : null
          }
        />
      ) : (
        <>
          {/* Mobile: lista em um único card (Figma M/Corpo Clínico) */}
          <ul className="overflow-hidden rounded-card border border-border bg-surface lg:hidden">
            {medicos.map((m) => (
              <li
                key={m.id}
                className="flex items-center gap-3 border-b border-border px-4 py-3.5 last:border-b-0"
              >
                <Avatar nome={m.nome} size={48} />
                <div className="flex min-w-0 flex-1 flex-col items-start gap-1 leading-[normal]">
                  <p className="text-[15px] font-semibold text-text">{m.nome}</p>
                  <Badge>{m.especialidade}</Badge>
                  <p className="text-[12px] text-muted">
                    {formatUnidades(m.unidades)} · {formatDiasAtendimento(m.diasAtendimento)}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          {/* Desktop: cards de 282px, 4 por linha */}
          <ul className="hidden gap-6 lg:grid lg:grid-cols-3 xl:grid-cols-4">
            {medicos.map((m) => (
              <li
                key={m.id}
                className="flex flex-col items-center gap-2.5 rounded-card border border-border bg-surface p-6 text-center leading-[normal]"
              >
                <Avatar nome={m.nome} size={64} />
                <p className="text-[16px] font-semibold text-text">{m.nome}</p>
                <p className="text-[12px] text-muted">{m.crm}</p>
                <Badge>{m.especialidade}</Badge>
                <p className="text-[13px] text-muted">{formatUnidades(m.unidades)}</p>
                <p className="mt-auto w-full border-t border-border pt-2.5 text-[13px] font-medium text-text">
                  Atende: {formatDiasAtendimento(m.diasAtendimento)}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </Container>
  );
}
