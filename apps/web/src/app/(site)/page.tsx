import { can, POST_CATEGORIA_FILTRO_LABEL } from '@intranet/shared';
import { Newspaper } from 'lucide-react';
import { SectionTitle } from '@/components/brand/decor';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { parseCategoria } from '@/features/feed/categoria';
import { ComposerCard } from '@/features/feed/composer-card';
import { FeedFilters } from '@/features/feed/feed-filters';
import { PostCard, Timeline } from '@/features/feed/post-card';
import { ContactListCard } from '@/features/home/contact-list-card';
import { EventosCard } from '@/features/home/eventos-card';
import { Hero } from '@/features/home/hero';
import { QuickAccess } from '@/features/home/quick-access';
import {
  getBanners,
  getCelulares,
  getEventos,
  getExternalLinks,
  getFeed,
  getRamais,
  getSobreavisoVigente,
} from '@/lib/data';
import { getSession } from '@/lib/session';

export default async function Inicio({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const categoria = parseCategoria((await searchParams).categoria);
  const user = await getSession();
  const [banners, links, sobreaviso, celulares, ramais, eventos, posts] = await Promise.all([
    getBanners(),
    getExternalLinks(),
    getSobreavisoVigente(),
    getCelulares({ destaque: true }),
    getRamais({ destaque: true }),
    getEventos(),
    getFeed({ categoria, viewerUsername: user?.username ?? null }),
  ]);
  const podePublicar = can(user?.role, 'post:create');

  return (
    <>
      <Hero user={user} sobreaviso={sobreaviso} banners={banners} />

      <div className="mx-auto flex w-full max-w-[1248px] flex-col gap-10 px-4 pt-8 lg:gap-14 lg:px-6 lg:pt-12">
        <QuickAccess links={links} />

        <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-10">
          <section
            id="mural"
            aria-labelledby="mural-titulo"
            className="flex min-w-0 scroll-mt-24 flex-col gap-5"
          >
            <SectionTitle
              indice="02"
              titulo="Mural"
              id="mural-titulo"
              acao={<FeedFilters ativa={categoria} />}
            />

            {user && podePublicar ? <ComposerCard user={user} /> : null}

            {posts.length === 0 ? (
              <EmptyState
                icone={<Newspaper size={22} aria-hidden />}
                titulo={
                  categoria
                    ? `Nada em ${POST_CATEGORIA_FILTRO_LABEL[categoria]} por enquanto`
                    : 'O mural está em silêncio'
                }
                descricao={
                  categoria
                    ? 'Tente outra categoria ou veja tudo.'
                    : 'Comunicados, contratações e mudanças de agenda aparecem aqui assim que forem publicados.'
                }
                acao={
                  categoria ? (
                    <ButtonLink href="/#mural" variant="outline" size="sm">
                      Ver tudo
                    </ButtonLink>
                  ) : podePublicar ? (
                    <ButtonLink href="/publicacoes/nova" size="sm">
                      Escrever a primeira publicação
                    </ButtonLink>
                  ) : null
                }
              />
            ) : (
              <Timeline>
                {posts.map((p, i) => (
                  <PostCard key={p.id} post={p} logado={!!user} indice={i} />
                ))}
              </Timeline>
            )}
          </section>

          <aside aria-label="Contatos e agenda" className="flex flex-col gap-5">
            <SectionTitle indice="03" titulo="À mão" />
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
              <ContactListCard
                titulo="Ramais mais usados"
                itens={ramais.map((r) => ({ id: r.id, rotulo: r.rotulo, valor: r.numero }))}
                rodape={{ href: '/ramais', label: 'Todos os ramais' }}
              />
              <ContactListCard
                titulo="Celulares internos"
                itens={celulares.map((c) => ({
                  id: c.id,
                  rotulo: c.descricao,
                  valor: c.numero,
                  telefone: true,
                }))}
                rodape={{ href: '/ramais', label: 'Ver todos os contatos' }}
              />
              <EventosCard eventos={eventos} className="md:col-span-2 xl:col-span-1" />
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
