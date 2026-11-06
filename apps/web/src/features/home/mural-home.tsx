import {
  type BannerDTO,
  can,
  type CelularDTO,
  type EventoDTO,
  type ExternalLinkDTO,
  POST_CATEGORIA_FILTRO_LABEL,
  type PostCategoria,
  type PostDTO,
  type SessionUser,
  type SobreavisoDTO,
} from '@intranet/shared';
import { Megaphone, Newspaper, Smartphone } from 'lucide-react';
import type { ReactNode } from 'react';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ComposerCard } from '@/features/feed/composer-card';
import { FeedFilters } from '@/features/feed/feed-filters';
import { PostCard, Timeline } from '@/features/feed/post-card';
import { BannerCard } from './banner-card';
import { BoasVindas } from './boas-vindas';
import { ContactListCard } from './contact-list-card';
import { EventosCard } from './eventos-card';
import { QuickAccess } from './quick-access';
import { SobreavisoCard } from './sobreaviso-card';

export interface MuralHomeProps {
  user: SessionUser | null;
  posts: PostDTO[];
  categoria?: PostCategoria;
  banners: BannerDTO[];
  links: ExternalLinkDTO[];
  sobreaviso: SobreavisoDTO[];
  celulares: CelularDTO[];
  eventos: EventoDTO[];
  maxTtlMonths: number;
  /** Rota dos filtros do mural (a pré-visualização filtra na própria página). */
  base?: string;
  /** Faixa acima do layout (aviso da pré-visualização). */
  aviso?: ReactNode;
  /** Mural ligado (publicar, filtrar, listar). Desligado, mostra só um aviso de "em breve". */
  mural?: boolean;
  /** Depois da lista (o botão "Ver mais publicações" do mural de verdade). */
  depoisDaLista?: ReactNode;
}

/**
 * Início. Abre com a busca (o que o balcão mais faz). Depois: o Mural no centro e, à direita,
 * "quem chamar e o que vem aí" (sobreaviso, celulares, agenda).
 * xl: duas colunas, a direita fixa ao rolar. lg: os três cartões viram uma faixa acima do mural.
 * Celular: acesso rápido 3×3 (no desktop os sistemas estão na barra lateral), sobreaviso antes do
 * mural e os demais cartões depois dele.
 */
export function MuralHome({
  user,
  posts,
  categoria,
  banners,
  links,
  sobreaviso,
  celulares,
  eventos,
  maxTtlMonths,
  base = '/',
  aviso,
  mural = true,
  depoisDaLista,
}: MuralHomeProps) {
  const podePublicar = can(user?.role, 'post:create');
  const podeEditar = can(user?.role, 'post:update:any');
  const podeExcluir = can(user?.role, 'post:delete:any');
  const podeDiretorio = can(user?.role, 'directory:write');
  // A gestão monta a escala no painel; as demais pessoas cadastram o próprio sobreaviso.
  const novoSobreaviso = user
    ? podeDiretorio
      ? '/admin/sobreaviso?novo=1'
      : '/meus-contatos'
    : undefined;

  return (
    <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-5 px-4 pt-4 pb-8 sm:px-6 lg:gap-8 lg:px-10 lg:pt-8 lg:pb-14">
      {aviso}
      <BoasVindas user={user} />

      <QuickAccess links={links} id="atalhos" className="lg:hidden" />

      <div className="grid gap-5 lg:gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
        <aside
          aria-label="Quem chamar e agenda"
          className="order-last grid content-start gap-4 lg:order-first lg:grid-cols-2 xl:sticky xl:top-8 xl:order-last xl:grid-cols-1 xl:self-start"
        >
          <SobreavisoCard
            pessoas={sobreaviso}
            cadastrarHref={novoSobreaviso}
            className="hidden lg:flex"
          />
          <ContactListCard
            titulo="Celulares internos"
            itens={celulares.map((c) => ({
              id: c.id,
              rotulo: c.descricao,
              valor: c.numero,
              telefone: true,
            }))}
            rodape={{ href: '/ramais', label: 'Ramais e contatos' }}
            vazio="Nenhum celular cadastrado."
            IconeVazio={Smartphone}
            cadastrar={
              podeDiretorio
                ? { href: '/admin/celulares?novo=1', label: 'Cadastrar celular' }
                : undefined
            }
          />
          <EventosCard eventos={eventos} podeCadastrar={podeDiretorio} />
        </aside>

        <section
          id="mural"
          aria-labelledby="mural-titulo"
          className="flex min-w-0 scroll-mt-20 flex-col gap-4"
        >
          {/* Celular: "quem chamar" antes do feed (abaixo dele ficaria fora de alcance). */}
          <SobreavisoCard
            pessoas={sobreaviso}
            id="sobreaviso-celular"
            cadastrarHref={novoSobreaviso}
            className="lg:hidden"
          />
          {banners.length > 0 ? <BannerCard banners={banners} /> : null}

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 pt-1">
            <h2
              id="mural-titulo"
              className="font-titulo text-[22px] font-bold tracking-[-0.015em] text-text lg:text-[24px]"
            >
              Mural
            </h2>
            {mural ? <FeedFilters ativa={categoria} base={base} /> : null}
          </div>

          {mural && user && podePublicar ? (
            <ComposerCard user={user} maxTtlMonths={maxTtlMonths} />
          ) : null}

          {!mural ? (
            <EmptyState
              icone={<Megaphone size={20} aria-hidden />}
              titulo="O mural chega em breve"
              descricao="Comunicados, contratações e avisos da clínica vão aparecer aqui. Por enquanto, use os ramais, os convênios e os sistemas pelo menu."
            />
          ) : posts.length === 0 ? (
            <EmptyState
              icone={
                categoria ? (
                  <Newspaper size={20} aria-hidden />
                ) : (
                  <Megaphone size={20} aria-hidden />
                )
              }
              titulo={
                categoria
                  ? `Nenhuma publicação em ${POST_CATEGORIA_FILTRO_LABEL[categoria]}`
                  : 'O mural está em dia'
              }
              descricao={
                categoria
                  ? 'Tente outra categoria ou veja todas as publicações.'
                  : podePublicar
                    ? 'Nenhum aviso publicado ainda. Comunicados, contratações e eventos que você publicar aparecem aqui para todos.'
                    : 'Nenhum aviso publicado ainda. Comunicados, contratações e eventos da clínica aparecem aqui.'
              }
              acao={
                categoria ? (
                  <ButtonLink href={`${base}#mural`} variant="outline" size="sm">
                    Ver todas
                  </ButtonLink>
                ) : null
              }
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
          {depoisDaLista}
        </section>
      </div>
    </div>
  );
}
