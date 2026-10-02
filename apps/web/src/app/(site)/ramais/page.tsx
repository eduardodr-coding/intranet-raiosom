import { agruparRamaisPorLocal, UNIDADE_LABEL, UNIDADES, type Unidade } from '@intranet/shared';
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
  const grupos = agruparRamaisPorLocal(ramais);

  return (
    <Container>
      <PageHeader
        titulo="Ramais e Contatos"
        descricao="Ramais por andar e unidade, celulares internos e sobreaviso. Clique no ramal para copiar."
        lateral={
          ramais.length ? `${ramais.length} ${ramais.length === 1 ? 'ramal' : 'ramais'}` : undefined
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchForm
          id="busca-ramais"
          action="/ramais"
          label="Buscar ramal por nome, setor ou número"
          placeholder="Nome, setor ou número"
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
        <div className="flex min-w-0 flex-col gap-4">
          {ramais.length === 0 ? (
            <section
              aria-label="Ramais internos"
              className="flex flex-col items-center gap-3 rounded-card border border-border bg-surface px-6 py-10 text-center"
            >
              <p className="text-[14px] text-muted">
                {q || unidade ? 'Nenhum ramal encontrado.' : 'Nenhum ramal cadastrado.'}
              </p>
              {q || unidade ? (
                <ButtonLink href="/ramais" variant="outline" size="sm">
                  Limpar filtros
                </ButtonLink>
              ) : null}
            </section>
          ) : (
            grupos.map((g) => {
              const titulo = g.local ?? 'Outros';
              const n = `${g.ramais.length} ${g.ramais.length === 1 ? 'ramal' : 'ramais'}`;
              // A unidade só aparece quando a lista mistura as duas e o título não já é ela.
              const comUnidade = !unidade && titulo !== UNIDADE_LABEL[g.unidade];
              return (
                <section
                  key={g.chave}
                  aria-labelledby={`grupo-${g.chave}`}
                  className="overflow-hidden rounded-card border border-border bg-surface"
                >
                  <PanelHeader
                    titulo={titulo}
                    id={`grupo-${g.chave}`}
                    apoio={comUnidade ? `${UNIDADE_LABEL[g.unidade]} · ${n}` : n}
                  />
                  <ul className="grid px-4 py-1 md:grid-cols-2 md:gap-x-8 lg:px-5">
                    {g.ramais.map((r) => (
                      <li
                        key={r.id}
                        className="flex items-baseline gap-2 border-b border-border py-2.5"
                      >
                        <span
                          className="min-w-0 truncate text-[14px] text-text"
                          title={r.descricao}
                        >
                          {r.descricao}
                        </span>
                        <span aria-hidden className="leader" />
                        <CopyNumber numero={r.numero} className="shrink-0 text-[15px]" />
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })
          )}
        </div>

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
