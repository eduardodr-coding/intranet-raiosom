import { can, POST_CATEGORIA_FILTRO_LABEL } from '@intranet/shared';
import { Newspaper } from 'lucide-react';
import { Container } from '@/components/layout/container';
import { linhaDoPerfil } from '@/lib/perfil';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { parseCategoria } from '@/features/feed/categoria';
import { ComposerCard } from '@/features/feed/composer-card';
import { FeedFilters } from '@/features/feed/feed-filters';
import { PostCard } from '@/features/feed/post-card';
import { BannerCarousel } from '@/features/home/banner-carousel';
import { ContactListCard } from '@/features/home/contact-list-card';
import { EventosCard } from '@/features/home/eventos-card';
import { QuickAccess } from '@/features/home/quick-access';
import { SobreavisoCard } from '@/features/home/sobreaviso-card';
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
    <Container className="gap-[22px] xl:flex-row xl:items-start xl:gap-6">
      <h1 className="sr-only">Início</h1>

      <div className="flex min-w-0 flex-1 flex-col gap-[22px] lg:gap-8">
        {/* Mobile logado (Figma M/Início logado): saudação e composer no topo, sem banner */}
        {user ? (
          <div className="flex flex-col gap-0.5 lg:hidden">
            <p className="text-[22px] leading-[normal] font-bold text-text">
              Olá, {user.nome.split(' ')[0]}
            </p>
            <p className="text-[13px] text-muted">{linhaDoPerfil(user)}</p>
          </div>
        ) : null}
        {user && podePublicar ? <ComposerCard user={user} className="lg:hidden" /> : null}

        {banners.length > 0 ? (
          <BannerCarousel banners={banners} className={user ? 'hidden lg:flex' : undefined} />
        ) : null}

        <QuickAccess links={links} />

        {!user ? <SobreavisoCard pessoas={sobreaviso} className="lg:hidden" /> : null}

        <section
          id="mural"
          aria-labelledby="mural-titulo"
          className="flex scroll-mt-32 flex-col gap-3 lg:gap-4"
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <h2 id="mural-titulo" className="text-[17px] font-bold text-text lg:text-[20px]">
              Mural de notícias
            </h2>
            <FeedFilters ativa={categoria} />
          </div>

          {user && podePublicar ? <ComposerCard user={user} className="hidden lg:flex" /> : null}

          {posts.length === 0 ? (
            <EmptyState
              icone={<Newspaper size={22} aria-hidden />}
              titulo={
                categoria
                  ? `Nenhuma publicação em ${POST_CATEGORIA_FILTRO_LABEL[categoria]}`
                  : 'Ainda não há publicações'
              }
              descricao={
                categoria
                  ? 'Tente outra categoria ou veja todas as publicações.'
                  : 'Comunicados, contratações e agenda aparecem aqui assim que forem publicados.'
              }
              acao={
                categoria ? (
                  <ButtonLink href="/#mural" variant="soft">
                    Ver todas
                  </ButtonLink>
                ) : null
              }
            />
          ) : (
            <div className="flex flex-col gap-3 lg:gap-4">
              {posts.map((p) => (
                <PostCard key={p.id} post={p} logado={!!user} />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Lateral: à direita a partir de 1280px; entre 1024 e 1280 desce para baixo do feed */}
      <aside
        aria-label="Contatos e eventos"
        className="hidden gap-4 lg:grid lg:grid-cols-2 xl:flex xl:w-[320px] xl:shrink-0 xl:flex-col"
      >
        <SobreavisoCard pessoas={sobreaviso} />
        <ContactListCard
          titulo="Celulares internos"
          denso
          itens={celulares.map((c) => ({
            id: c.id,
            rotulo: c.descricao,
            valor: c.numero,
            telefone: true,
          }))}
          rodape={{ href: '/ramais', label: 'Ver todos os contatos' }}
        />
        <ContactListCard
          titulo="Ramais mais usados"
          denso
          itens={ramais.map((r) => ({ id: r.id, rotulo: r.rotulo, valor: r.numero }))}
          rodape={{ href: '/ramais', label: 'Lista completa' }}
        />
        <EventosCard eventos={eventos} />
      </aside>
    </Container>
  );
}
