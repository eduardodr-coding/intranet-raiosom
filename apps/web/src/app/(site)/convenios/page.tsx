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
import { ConvenioCard } from '@/features/directory/convenio-card';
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

  return (
    <Container>
      <PageHeader
        titulo="Convênios"
        descricao="Convênios aceitos, exames cobertos e regras de autorização."
        descricaoCurta="Exames cobertos e regras de autorização."
        acao={
          podeCadastrar ? (
            <>
              <ButtonLink
                href="/admin/convenios?novo=1"
                variant="soft"
                className="w-full lg:hidden"
              >
                + Cadastrar convênio
              </ButtonLink>
              <ButtonLink href="/admin/convenios?novo=1" className="hidden lg:inline-flex">
                + Cadastrar convênio
              </ButtonLink>
            </>
          ) : null
        }
      />

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-3">
        <SearchForm
          action="/convenios"
          label="Buscar convênio"
          placeholder="Buscar convênio"
          defaultValue={q}
          hidden={{ status }}
          className="lg:w-[360px]"
        />
        <ChipRow aria-label="Filtrar por situação">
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
          icone={<FileSearch size={22} aria-hidden />}
          titulo={q || status ? 'Nenhum convênio encontrado' : 'Nenhum convênio cadastrado'}
          descricao={
            q || status
              ? 'Confira a grafia ou limpe os filtros.'
              : 'Os convênios cadastrados no painel aparecem aqui.'
          }
          acao={
            q || status ? (
              <ButtonLink href="/convenios" variant="soft">
                Limpar filtros
              </ButtonLink>
            ) : null
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-6 xl:grid-cols-3">
          {convenios.map((c) => (
            <ConvenioCard key={c.id} c={c} />
          ))}
        </div>
      )}
    </Container>
  );
}
