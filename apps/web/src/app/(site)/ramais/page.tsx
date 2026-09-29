import { UNIDADE_LABEL, UNIDADES, type Unidade } from '@intranet/shared';
import { Container } from '@/components/layout/container';
import { ButtonLink } from '@/components/ui/button';
import { PanelHeader } from '@/components/ui/card';
import { ChipLink, ChipRow } from '@/components/ui/chip';
import { CopyNumber } from '@/components/ui/copy-number';
import { SearchForm } from '@/components/ui/field';
import { PageHeader } from '@/components/ui/page-header';
import { ContactListCard } from '@/features/home/contact-list-card';
import { SobreavisoCard } from '@/features/home/sobreaviso-card';
import { getCelulares, getRamais, getSobreavisoVigente } from '@/lib/data';
import { comParams, textoParam } from '@/lib/url';

export const metadata = { title: 'Ramais e Contatos' };

const parseUnidade = (v: unknown): Unidade | undefined =>
  (UNIDADES as readonly unknown[]).includes(v) ? (v as Unidade) : undefined;

export default async function Ramais({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const unidade = parseUnidade(sp.unidade);
  const q = textoParam(sp.q);
  const [ramais, celulares, sobreaviso] = await Promise.all([
    getRamais({ unidade, q }),
    getCelulares(),
    getSobreavisoVigente(),
  ]);

  return (
    <Container>
      <PageHeader
        titulo="Ramais e Contatos"
        descricao="Ramais por setor, celulares internos e sobreaviso. Clique no ramal para copiar."
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchForm
          id="busca-ramais"
          action="/ramais"
          label="Buscar setor ou ramal"
          placeholder="Setor ou número"
          defaultValue={q}
          hidden={{ unidade }}
          className="lg:w-[300px]"
        />
        <ChipRow aria-label="Filtrar por unidade" className="self-start">
          <ChipLink href={comParams('/ramais', { q })} ativo={!unidade}>
            Todas
          </ChipLink>
          {UNIDADES.map((u) => (
            <ChipLink key={u} href={comParams('/ramais', { unidade: u, q })} ativo={unidade === u}>
              {UNIDADE_LABEL[u]}
            </ChipLink>
          ))}
        </ChipRow>
      </div>

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-6">
        <section
          aria-labelledby="ramais-titulo"
          className="overflow-hidden rounded-card border border-border bg-surface"
        >
          <PanelHeader
            titulo="Ramais internos"
            id="ramais-titulo"
            apoio={ramais.length ? `${ramais.length} ramais` : undefined}
          />
          {ramais.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
              <p className="text-[14px] text-muted">
                {q || unidade ? 'Nenhum ramal encontrado.' : 'Nenhum ramal cadastrado.'}
              </p>
              {q || unidade ? (
                <ButtonLink href="/ramais" variant="outline" size="sm">
                  Limpar filtros
                </ButtonLink>
              ) : null}
            </div>
          ) : (
            <ul className="grid px-4 py-1 md:grid-cols-2 md:gap-x-8 lg:px-5">
              {ramais.map((r) => (
                <li key={r.id} className="flex items-baseline gap-2 border-b border-border py-2.5">
                  <span className="min-w-0 truncate text-[14px] text-text">{r.setor}</span>
                  <span className="shrink-0 text-[12px] text-muted">
                    {UNIDADE_LABEL[r.unidade]}
                  </span>
                  <span aria-hidden className="leader" />
                  <CopyNumber numero={r.numero} className="shrink-0 text-[15px]" />
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-col gap-4">
          <SobreavisoCard pessoas={sobreaviso} />
          <ContactListCard
            titulo="Celulares internos"
            itens={celulares.map((c) => ({
              id: c.id,
              rotulo: c.descricao,
              valor: c.numero,
              telefone: true,
            }))}
            vazio="Nenhum celular cadastrado."
          />
        </div>
      </div>
    </Container>
  );
}
