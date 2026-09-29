import {
  can,
  CONVENIO_STATUS,
  CONVENIO_STATUS_FILTRO_LABEL,
  type ConvenioStatus,
} from '@intranet/shared';
import { FileSearch } from 'lucide-react';
import { Container } from '@/components/layout/container';
import { ButtonLink } from '@/components/ui/button';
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
    <Container>
      <PageHeader
        titulo="Convênios"
        descricao="Exames cobertos e regras de autorização de cada convênio."
        acao={
          podeCadastrar ? (
            <ButtonLink href="/admin/convenios?novo=1">Cadastrar convênio</ButtonLink>
          ) : null
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchForm
          action="/convenios"
          label="Buscar convênio"
          placeholder="Buscar por nome ou exame"
          defaultValue={q}
          hidden={{ status }}
          className="lg:w-[340px]"
        />
        <ChipRow aria-label="Filtrar por situação" className="self-start">
          <ChipLink href={comParams('/convenios', { q })} ativo={!status}>
            Todos
          </ChipLink>
          {CONVENIO_STATUS.map((s) => (
            <ChipLink key={s} href={comParams('/convenios', { status: s, q })} ativo={status === s}>
              {CONVENIO_STATUS_FILTRO_LABEL[s]}
            </ChipLink>
          ))}
        </ChipRow>
      </div>

      {convenios.length === 0 ? (
        <EmptyState
          icone={<FileSearch size={20} aria-hidden />}
          titulo={filtrando ? 'Nenhum convênio encontrado' : 'Nenhum convênio cadastrado'}
          descricao={
            filtrando
              ? 'Confira a grafia ou limpe os filtros.'
              : 'Os convênios cadastrados no painel aparecem aqui.'
          }
          acao={
            filtrando ? (
              <ButtonLink href="/convenios" variant="outline" size="sm">
                Limpar filtros
              </ButtonLink>
            ) : null
          }
        />
      ) : (
        <ConvenioList convenios={convenios} />
      )}
    </Container>
  );
}
