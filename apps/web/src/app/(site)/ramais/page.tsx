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
    <>
      <PageHeader
        titulo="Ramais e Contatos"
        descricao="Ramais por setor, celulares internos e quem atende urgências agora. Clique no ramal para copiar."
        descricaoCurta="Toque no ramal para copiar."
      />
      <Container>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <SearchForm
            id="busca-ramais"
            action="/ramais"
            label="Buscar setor ou ramal"
            placeholder="Setor ou número"
            defaultValue={q}
            hidden={{ unidade }}
            className="lg:w-[320px]"
          />
          <ChipRow aria-label="Filtrar por unidade" className="self-start">
            <ChipLink href={comParams('/ramais', { q })} ativo={!unidade}>
              Todas
            </ChipLink>
            {UNIDADES.map((u) => (
              <ChipLink
                key={u}
                href={comParams('/ramais', { unidade: u, q })}
                ativo={unidade === u}
              >
                {UNIDADE_LABEL[u]}
              </ChipLink>
            ))}
          </ChipRow>
        </div>

        <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-6">
          <section
            aria-labelledby="ramais-titulo"
            className="overflow-hidden rounded-card border border-border bg-surface"
          >
            <PanelHeader
              titulo="Ramais internos"
              id="ramais-titulo"
              apoio={`${ramais.length} ramais`}
            />
            {ramais.length === 0 ? (
              <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
                <p className="font-display text-[17px] font-semibold text-text">
                  Nenhum ramal encontrado
                </p>
                {q || unidade ? (
                  <ButtonLink href="/ramais" variant="outline" size="sm">
                    Limpar filtros
                  </ButtonLink>
                ) : null}
              </div>
            ) : (
              <ul className="grid px-4 py-2 md:grid-cols-2 md:gap-x-10 lg:px-5">
                {ramais.map((r, i) => (
                  <li
                    key={r.id}
                    className="flex animate-rise items-baseline gap-2 border-b border-border/70 py-3 last:border-b-0 md:[&:nth-last-child(2)]:border-b-0"
                    style={{ animationDelay: `${Math.min(i, 16) * 25}ms` }}
                  >
                    <span className="min-w-0 truncate text-[14.5px] font-medium text-text">
                      {r.setor}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] tracking-[0.1em] text-muted uppercase">
                      {UNIDADE_LABEL[r.unidade]}
                    </span>
                    <span aria-hidden className="leader" />
                    <CopyNumber numero={r.numero} className="min-w-[4.5rem] shrink-0 text-[17px]" />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="flex flex-col gap-5 lg:sticky lg:top-24">
            <SobreavisoCard pessoas={sobreaviso} />
            <ContactListCard
              titulo="Celulares internos"
              itens={celulares.map((c) => ({
                id: c.id,
                rotulo: c.descricao,
                valor: c.numero,
                telefone: true,
              }))}
            />
          </div>
        </div>
      </Container>
    </>
  );
}
