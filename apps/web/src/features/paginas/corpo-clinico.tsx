import type { MedicoDTO } from '@intranet/shared';
import { Stethoscope } from 'lucide-react';
import { Container } from '@/components/layout/container';
import { ButtonLink } from '@/components/ui/button';
import { ChipLink, ChipRow } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { SearchForm } from '@/components/ui/field';
import { PageHeader } from '@/components/ui/page-header';
import { CartaoMedico } from '@/features/directory/cartao-medico';
import { comParams } from '@/lib/url';

/** Página Corpo Clínico (a mesma no modo servidor e no site em páginas prontas). */
export function CorpoClinicoPagina({
  medicos,
  especialidades,
  esp,
  q,
  podeCadastrar,
}: {
  medicos: MedicoDTO[];
  especialidades: string[];
  esp: string | undefined;
  q: string | undefined;
  podeCadastrar: boolean;
}) {
  const filtrando = Boolean(q || esp);

  return (
    <Container>
      <PageHeader
        titulo="Corpo Clínico"
        descricao="Médicos e dentistas, com conselho, especialidade e unidades de atendimento."
        acao={
          podeCadastrar ? (
            <ButtonLink href="/admin/corpo-clinico?novo=1">Cadastrar profissional</ButtonLink>
          ) : null
        }
        lateral={
          medicos.length
            ? `${medicos.length} ${medicos.length === 1 ? 'profissional' : 'profissionais'}`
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
                Cadastrar profissional
              </ButtonLink>
            ) : null
          }
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {medicos.map((m) => (
            <CartaoMedico key={m.id} m={m} />
          ))}
        </ul>
      )}
    </Container>
  );
}
