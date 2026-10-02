import {
  type BannerDTO,
  can,
  type CelularDTO,
  type EventoDTO,
  type ExternalLinkDTO,
  POST_CATEGORIA_FILTRO_LABEL,
  type PostCategoria,
  type PostDTO,
  type RamalDTO,
  type SessionUser,
  type SobreavisoDTO,
} from '@intranet/shared';
import { Newspaper, Phone, Smartphone } from 'lucide-react';
import Image from 'next/image';
import type { ReactNode } from 'react';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ComposerCard } from '@/features/feed/composer-card';
import { FeedFilters } from '@/features/feed/feed-filters';
import { PostCard, Timeline } from '@/features/feed/post-card';
import { BannerCard } from './banner-card';
import { ContactListCard } from './contact-list-card';
import { EventosCard } from './eventos-card';
import { ProfileCard, VisitorCard } from './profile-card';
import { QuickAccess } from './quick-access';
import { SobreavisoCard } from './sobreaviso-card';

const dataLonga = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

export interface MuralHomeProps {
  user: SessionUser | null;
  posts: PostDTO[];
  categoria?: PostCategoria;
  banners: BannerDTO[];
  links: ExternalLinkDTO[];
  sobreaviso: SobreavisoDTO[];
  celulares: CelularDTO[];
  ramais: RamalDTO[];
  eventos: EventoDTO[];
  maxTtlDays: number;
  /** Rota dos filtros do mural (a pré-visualização filtra na própria página). */
  base?: string;
  /** Faixa acima do layout (aviso da pré-visualização). */
  aviso?: ReactNode;
}

function SeloPadi() {
  return (
    <div className="flex items-center gap-3 px-1 pt-1">
      <Image
        src="/brand/selo-padi.png"
        alt="Qualidade PADI acreditada pelo CBR"
        width={44}
        height={44}
        className="shrink-0 rounded-full bg-seal p-0.5 shadow-card"
      />
      <p className="text-[12px] leading-snug text-muted">
        Qualidade PADI
        <br />
        acreditada pelo CBR
      </p>
    </div>
  );
}

/**
 * Home em três colunas no estilo feed. xl: crachá + acesso rápido | composer, filtros e feed
 * | contatos e agenda. lg: a coluna esquerda vira uma faixa no topo. Celular: uma coluna
 * (acesso rápido 3×3, composer, feed) acima da barra inferior.
 */
export function MuralHome({
  user,
  posts,
  categoria,
  banners,
  links,
  sobreaviso,
  celulares,
  ramais,
  eventos,
  maxTtlDays,
  base = '/',
  aviso,
}: MuralHomeProps) {
  const podePublicar = can(user?.role, 'post:create');
  const podeEditar = can(user?.role, 'post:update:any');
  const podeExcluir = can(user?.role, 'post:delete:any');
  const hoje = dataLonga.format(new Date());
  const cartaoPerfil = user ? <ProfileCard user={user} /> : <VisitorCard />;

  return (
    <div className="mx-auto w-full max-w-[1248px] px-4 pt-4 pb-6 lg:px-6 lg:pt-6">
      <h1 className="sr-only">Início · Intranet Raio Som</h1>
      {aviso}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-6 xl:grid-cols-[240px_minmax(0,1fr)_320px]">
        <aside
          aria-label="Seu perfil e acesso rápido"
          className="sticky top-[96px] hidden flex-col gap-4 self-start xl:flex"
        >
          {cartaoPerfil}
          <QuickAccess links={links} variante="lista" id="atalhos-coluna" />
        </aside>

        <div className="hidden gap-6 lg:col-span-2 lg:grid lg:grid-cols-[260px_minmax(0,1fr)] xl:hidden">
          {cartaoPerfil}
          <QuickAccess
            links={links}
            variante="lista"
            id="atalhos-faixa"
            listaClassName="grid grid-cols-3 gap-x-1"
          />
        </div>

        <QuickAccess links={links} id="atalhos" className="lg:hidden" />

        <section
          id="mural"
          aria-labelledby="mural-titulo"
          className="flex min-w-0 scroll-mt-24 flex-col gap-3"
        >
          {banners.length > 0 ? <BannerCard banners={banners} /> : null}
          {user && podePublicar ? <ComposerCard user={user} maxTtlDays={maxTtlDays} /> : null}
          {/* Celular: "quem chamar" antes do feed (abaixo dele ficaria fora de alcance). */}
          <SobreavisoCard pessoas={sobreaviso} id="sobreaviso-celular" className="lg:hidden" />

          <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col">
              <h2
                id="mural-titulo"
                className="font-titulo text-[24px] font-bold tracking-[-0.01em] text-text lg:text-[26px]"
              >
                Mural
              </h2>
              <p className="text-[12.5px] text-muted first-letter:uppercase">{hoje}</p>
            </div>
            <FeedFilters ativa={categoria} base={base} />
          </div>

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
                  <ButtonLink href={`${base}#mural`} variant="outline" size="sm">
                    Ver todas
                  </ButtonLink>
                ) : null
              }
              className="shadow-card"
            />
          ) : (
            <Timeline>
              {posts.map((p, i) => (
                <PostCard
                  key={p.id}
                  post={p}
                  indice={i}
                  logado={!!user}
                  podeEditar={podeEditar}
                  podeExcluir={podeExcluir}
                  nomeUsuario={user?.nome}
                />
              ))}
            </Timeline>
          )}
        </section>

        <aside aria-label="Contatos e agenda" className="flex flex-col gap-4">
          <SobreavisoCard pessoas={sobreaviso} className="hidden lg:flex" />
          <ContactListCard
            titulo="Ramais mais usados"
            itens={ramais.map((r) => ({ id: r.id, rotulo: r.rotulo, valor: r.numero }))}
            rodape={{ href: '/ramais', label: 'Todos os ramais' }}
            vazio="Nenhum ramal cadastrado."
            IconeVazio={Phone}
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
            IconeVazio={Smartphone}
          />
          <EventosCard eventos={eventos} podeCadastrar={can(user?.role, 'directory:write')} />
          <SeloPadi />
        </aside>
      </div>
    </div>
  );
}
