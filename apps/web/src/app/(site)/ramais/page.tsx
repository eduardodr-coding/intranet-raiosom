import { UNIDADE_LABEL, UNIDADES, type Unidade } from '@intranet/shared';
import { Smartphone } from 'lucide-react';
import { Container } from '@/components/layout/container';
import { ChipLink, ChipRow } from '@/components/ui/chip';
import { PageHeader } from '@/components/ui/page-header';
import { RamaisDiretorio } from '@/features/directory/ramais-diretorio';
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
  // O filtro por texto acontece no navegador (instantâneo); a unidade vem do servidor.
  const [ramais, celulares, sobreaviso] = await Promise.all([
    getRamais({ unidade }),
    getCelulares(),
    getSobreavisoVigente(),
  ]);

  return (
    <Container>
      <PageHeader
        titulo="Ramais e Contatos"
        descricao="Ramais por local e unidade, celulares internos e o sobreaviso de TI. Clique no número para copiar."
      />

      <div className="grid gap-5 lg:gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <aside
          aria-label="Sobreaviso e celulares"
          className="order-last grid content-start gap-4 lg:order-first lg:grid-cols-2 xl:sticky xl:top-6 xl:order-last xl:grid-cols-1 xl:self-start"
        >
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
            IconeVazio={Smartphone}
          />
        </aside>

        <RamaisDiretorio
          ramais={ramais}
          qInicial={q ?? ''}
          unidade={unidade}
          unidadeFiltro={
            <ChipRow aria-label="Filtrar por unidade" className="self-start shadow-card">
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
          }
        />
      </div>
    </Container>
  );
}
