import { can, formatUnidades } from '@intranet/shared';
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
import { getSession } from '@/lib/session';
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
  const filtrando = Boolean(q || esp);
  const podeCadastrar = can((await getSession())?.role, 'directory:write');

  return (
    <Container>
      <PageHeader
        titulo="Corpo Clínico"
        descricao="Médicos, especialidades e dias de atendimento por unidade."
        acao={
          podeCadastrar ? (
            <ButtonLink href="/admin/corpo-clinico?novo=1">Cadastrar médico</ButtonLink>
          ) : null
        }
        lateral={
          medicos.length
            ? `${medicos.length} ${medicos.length === 1 ? 'médico' : 'médicos'}`
            : undefined
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchForm
          action="/corpo-clinico"
          label="Buscar médico ou especialidade"
          placeholder="Buscar médico ou especialidade"
          defaultValue={q}
          hidden={{ especialidade: esp }}
          className="lg:w-[340px]"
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
          icone={<Stethoscope size={20} aria-hidden />}
          titulo={filtrando ? 'Nenhum médico encontrado' : 'Nenhum médico cadastrado'}
          descricao={
            filtrando
              ? 'Confira a grafia ou limpe os filtros.'
              : 'O corpo clínico cadastrado no painel aparece aqui.'
          }
          acao={
            filtrando ? (
              <ButtonLink href="/corpo-clinico" variant="outline" size="sm">
                Limpar filtros
              </ButtonLink>
            ) : podeCadastrar ? (
              <ButtonLink href="/admin/corpo-clinico?novo=1" size="sm">
                Cadastrar médico
              </ButtonLink>
            ) : null
          }
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4 xl:grid-cols-4">
          {medicos.map((m) => (
            <li
              key={m.id}
              className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4 shadow-card"
            >
              <div className="flex items-center gap-3">
                <Avatar nome={m.nome} src={m.fotoUrl} size={44} />
                <div className="flex min-w-0 flex-col">
                  <h2 className="truncate text-[15px] font-semibold text-text">{m.nome}</h2>
                  <p className="text-[12px] text-muted">{m.crm}</p>
                </div>
              </div>
              <div className="flex flex-col gap-0.5 text-[13px]">
                <span className="font-medium text-text">{m.especialidade}</span>
                <span className="text-muted">{formatUnidades(m.unidades)}</span>
              </div>
              <WeekStrip dias={m.diasAtendimento} />
            </li>
          ))}
        </ul>
      )}
    </Container>
  );
}
