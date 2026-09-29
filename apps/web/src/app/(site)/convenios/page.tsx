import {
  can,
  CONVENIO_STATUS,
  CONVENIO_STATUS_FILTRO_LABEL,
  type ConvenioStatus,
} from '@intranet/shared';
import { FileSearch } from 'lucide-react';
import { Container } from '@/components/layout/container';
import { ButtonLink, Seta } from '@/components/ui/button';
import { ChipLink, ChipRow } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { SearchForm } from '@/components/ui/field';
import { PageHeader } from '@/components/ui/page-header';
import { ConvenioList } from '@/features/directory/convenio-row';
import { getConvenios } from '@/lib/data';
import { getSession } from '@/lib/session';
import { comParams, textoParam } from '@/lib/url';

export const metadata = { title: 'Convênios' };

const parseStatus = (v: unknown): ConvenioStatus | undefined =>
  (CONVENIO_STATUS as readonly unknown[]).includes(v) ? (v as ConvenioStatus) : undefined;

export default async function Convenios({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const status = parseStatus(sp.status);
  const q = textoParam(sp.q);
  const [user, convenios] = await Promise.all([getSession(), getConvenios({ status, q })]);
  const podeCadastrar = can(user?.role, 'directory:write');
  const filtrando = Boolean(q || status);

  return (
    <>
      <PageHeader
        titulo="Convênios"
        descricao="Quais exames cada convênio cobre e como autorizar antes de agendar."
        descricaoCurta="Cobertura e regras de autorização."
        lateral={convenios.length ? `${convenios.length} convênios` : undefined}
        acao={
          podeCadastrar ? (
            <ButtonLink href="/admin/convenios?novo=1" variant="accent">
              Cadastrar convênio <Seta />
            </ButtonLink>
          ) : null
        }
      />
      <Container>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <SearchForm
            action="/convenios"
            label="Buscar convênio"
            placeholder="Buscar por nome, sigla ou exame"
            defaultValue={q}
            hidden={{ status }}
            className="lg:w-[360px]"
          />
          <ChipRow aria-label="Filtrar por situação" className="self-start">
            <ChipLink href={comParams('/convenios', { q })} ativo={!status}>
              Todos
            </ChipLink>
            {CONVENIO_STATUS.map((s) => (
              <ChipLink
                key={s}
                href={comParams('/convenios', { status: s, q })}
                ativo={status === s}
              >
                {CONVENIO_STATUS_FILTRO_LABEL[s]}
              </ChipLink>
            ))}
          </ChipRow>
        </div>

        {convenios.length === 0 ? (
          <EmptyState
            icone={<FileSearch size={22} aria-hidden />}
            titulo={
              filtrando ? 'Nenhum convênio com esse filtro' : 'Nenhum convênio cadastrado ainda'
            }
            descricao={
              filtrando
                ? 'Confira a grafia ou limpe os filtros.'
                : 'Assim que o Faturamento cadastrar os convênios no painel, a cobertura e as regras de autorização aparecem aqui para toda a clínica.'
            }
            acao={
              filtrando ? (
                <ButtonLink href="/convenios" variant="outline" size="sm">
                  Limpar filtros
                </ButtonLink>
              ) : podeCadastrar ? (
                <ButtonLink href="/admin/convenios?novo=1" size="sm">
                  Cadastrar o primeiro
                </ButtonLink>
              ) : null
            }
          />
        ) : (
          <ConvenioList convenios={convenios} />
        )}
      </Container>
    </>
  );
}
