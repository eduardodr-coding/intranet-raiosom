import { UNIDADE_LABEL, UNIDADES, type Unidade } from '@intranet/shared';
import { Container } from '@/components/layout/container';
import { ButtonLink } from '@/components/ui/button';
import { ChipLink, ChipRow } from '@/components/ui/chip';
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

  const chips = (
    <ChipRow aria-label="Filtrar por unidade" className="lg:flex-nowrap">
      <ChipLink href={comParams('/ramais', { q })} ativo={!unidade}>
        Todas
      </ChipLink>
      {UNIDADES.map((u) => (
        <ChipLink key={u} href={comParams('/ramais', { unidade: u, q })} ativo={unidade === u}>
          {UNIDADE_LABEL[u]}
        </ChipLink>
      ))}
    </ChipRow>
  );
  const busca = (className: string, id: string) => (
    <SearchForm
      id={id}
      action="/ramais"
      label="Buscar setor ou ramal"
      placeholder="Buscar setor ou ramal"
      defaultValue={q}
      hidden={{ unidade }}
      className={className}
    />
  );

  return (
    <Container>
      <PageHeader
        titulo="Ramais e Contatos"
        descricao="Ramais por setor, celulares internos e contatos de sobreaviso."
        descricaoCurta="Ramais, celulares internos e sobreaviso."
      />

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <section
          aria-labelledby="ramais-titulo"
          className="order-last overflow-hidden rounded-card border border-border bg-surface lg:order-none"
        >
          <div className="flex flex-col gap-2.5 p-4 pb-1.5 lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:p-5">
            <h2 id="ramais-titulo" className="text-[15px] font-bold text-text lg:text-[18px]">
              Ramais internos
            </h2>
            <div className="flex flex-col gap-2.5 lg:hidden">
              {busca('w-full', 'busca-ramais-mobile')}
              {chips}
            </div>
            <div className="hidden items-center gap-2 lg:flex">
              {chips}
              {busca('w-[220px]', 'busca-ramais-desktop')}
            </div>
          </div>

          {ramais.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
              <p className="text-[15px] font-semibold text-text">Nenhum ramal encontrado</p>
              {q || unidade ? (
                <ButtonLink href="/ramais" variant="soft" size="sm">
                  Limpar filtros
                </ButtonLink>
              ) : null}
            </div>
          ) : (
            <>
              {/* Mobile */}
              <ul className="px-4 pb-2 lg:hidden">
                {ramais.map((r) => (
                  <li
                    key={r.id}
                    className="flex items-center justify-between gap-3 border-b border-border py-2.5 leading-[normal] last:border-b-0"
                  >
                    <span className="flex min-w-0 flex-col gap-px">
                      <span className="truncate text-[14px] font-medium text-text">{r.setor}</span>
                      <span className="text-[11px] text-muted">{UNIDADE_LABEL[r.unidade]}</span>
                    </span>
                    <span className="text-[14px] font-bold text-primary-ink">{r.numero}</span>
                  </li>
                ))}
              </ul>
              {/* Desktop */}
              <table className="hidden w-full text-left leading-[normal] lg:table">
                <thead className="border-y border-border bg-bg text-[12px] font-semibold text-muted">
                  <tr>
                    <th scope="col" className="w-[49%] px-5 py-2.5 font-semibold">
                      SETOR
                    </th>
                    <th scope="col" className="w-[18%] px-5 py-2.5 font-semibold">
                      RAMAL
                    </th>
                    <th scope="col" className="px-5 py-2.5 font-semibold">
                      UNIDADE
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ramais.map((r) => (
                    <tr key={r.id} className="border-b border-border last:border-b-0">
                      <th scope="row" className="px-5 py-[13px] text-[14px] font-medium text-text">
                        {r.setor}
                      </th>
                      <td className="px-5 py-[13px] text-[15px] font-bold text-primary-ink">
                        {r.numero}
                      </td>
                      <td className="px-5 py-[13px] text-[14px] text-muted">
                        {UNIDADE_LABEL[r.unidade]}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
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
          />
        </div>
      </div>
    </Container>
  );
}
