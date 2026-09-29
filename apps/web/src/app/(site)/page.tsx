import { can, POST_CATEGORIA_FILTRO_LABEL } from '@intranet/shared';
import { Newspaper } from 'lucide-react';
import { Container } from '@/components/layout/container';
import { ButtonLink } from '@/components/ui/button';
import { SectionTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { parseCategoria } from '@/features/feed/categoria';
import { ComposerCard } from '@/features/feed/composer-card';
import { FeedFilters } from '@/features/feed/feed-filters';
import { PostCard, Timeline } from '@/features/feed/post-card';
import { BannerCard } from '@/features/home/banner-card';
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

const dataLonga = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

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
  const hoje = dataLonga.format(new Date());

  return (
    <Container className="gap-6 lg:gap-8">
      <div className="flex flex-col gap-0.5">
        <p className="text-[13px] text-muted first-letter:uppercase">{hoje}</p>
        <h1 className="text-[22px] font-semibold text-text lg:text-[26px]">
          {user ? `Olá, ${user.nome.split(' ')[0]}` : 'Intranet Raio Som'}
        </h1>
      </div>

      {banners.length > 0 ? <BannerCard banners={banners} /> : null}

      <QuickAccess links={links} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px] xl:gap-8">
        <section
          id="mural"
          aria-labelledby="mural-titulo"
          className="flex min-w-0 scroll-mt-24 flex-col gap-3"
        >
          <SectionTitle titulo="Mural" id="mural-titulo" acao={<FeedFilters ativa={categoria} />} />

          {user && podePublicar ? <ComposerCard user={user} /> : null}

          {posts.length === 0 ? (
            <EmptyState
              icone={<Newspaper size={20} aria-hidden />}
              titulo={
                categoria
                  ? `Nenhuma publicação em ${POST_CATEGORIA_FILTRO_LABEL[categoria]}`
                  : 'Nenhuma publicação ainda'
              }
              descricao={
                categoria
                  ? 'Tente outra categoria.'
                  : 'Comunicados, contratações e avisos de agenda aparecem aqui.'
              }
              acao={
                categoria ? (
                  <ButtonLink href="/#mural" variant="outline" size="sm">
                    Ver todas
                  </ButtonLink>
                ) : null
              }
            />
          ) : (
            <Timeline>
              {posts.map((p) => (
                <PostCard key={p.id} post={p} logado={!!user} />
              ))}
            </Timeline>
          )}
        </section>

        <aside
          aria-label="Contatos e agenda"
          className="grid content-start gap-4 md:grid-cols-2 xl:grid-cols-1"
        >
          <SobreavisoCard pessoas={sobreaviso} />
          <ContactListCard
            titulo="Ramais mais usados"
            itens={ramais.map((r) => ({ id: r.id, rotulo: r.rotulo, valor: r.numero }))}
            rodape={{ href: '/ramais', label: 'Todos os ramais' }}
            vazio="Nenhum ramal cadastrado."
          />
          <ContactListCard
            titulo="Celulares internos"
            itens={celulares.map((c) => ({
              id: c.id,
              rotulo: c.descricao,
              valor: c.numero,
              telefone: true,
            }))}
            rodape={{ href: '/ramais', label: 'Todos os contatos' }}
            vazio="Nenhum celular cadastrado."
          />
          <EventosCard eventos={eventos} />
        </aside>
      </div>
    </Container>
  );
}
