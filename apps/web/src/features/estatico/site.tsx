'use client';

import {
  type BannerDTO,
  can,
  type CelularDTO,
  type EventoDTO,
  type Equipe,
  type ExternalLinkDTO,
  LIMITS,
  type PostCategoria,
  type PostDTO,
  type SessionUser,
  type SobreavisoDTO,
} from '@intranet/shared';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Container } from '@/components/layout/container';
import { Button, ButtonLink } from '@/components/ui/button';
import { toast } from '@/components/ui/toast';
import { parseCategoria } from '@/features/feed/categoria';
import { PostComposerForm } from '@/features/feed/post-composer-form';
import { PostCard, Timeline } from '@/features/feed/post-card';
import { ChangePasswordForm } from '@/features/auth/change-password-form';
import { LoginForm } from '@/features/auth/login-form';
import { MuralHome } from '@/features/home/mural-home';
import { BuscaPagina } from '@/features/paginas/busca';
import { ConveniosPagina, parseStatus } from '@/features/paginas/convenios';
import { CorpoClinicoPagina } from '@/features/paginas/corpo-clinico';
import { EquipePagina } from '@/features/paginas/equipe';
import { MeusContatosPagina } from '@/features/paginas/meus-contatos';
import { PerfilPagina } from '@/features/paginas/perfil';
import { parseUnidade, RamaisPagina } from '@/features/paginas/ramais';
import { ServicosPagina } from '@/features/paginas/servicos';
import { buscarDados, irPara, sessaoAtual } from '@/lib/cliente/api';
import * as d from '@/lib/cliente/dados';
import { buscarFeed, buscarPublicacao, type PaginaDoFeed } from '@/lib/cliente/mural';
import { useSessao } from '@/lib/cliente/sessao';
import { textoParam } from '@/lib/url';
import { caminhoInterno } from '@intranet/shared';
import { ComDados } from './base';
import { MURAL_LIGADO } from './shell';

/* Telas do site (fora do painel) no modo páginas prontas: os dados vêm da API em PHP. */

const param = (sp: URLSearchParams, nome: string) => sp.get(nome) ?? undefined;

export function InicioTela() {
  const user = useSessao();
  const sp = useSearchParams();
  const categoria = parseCategoria(param(sp, 'categoria'));
  return (
    <ComDados
      carregar={() =>
        Promise.all([
          d.getBanners(),
          d.getExternalLinks(),
          d.getSobreavisoVigente(),
          d.getCelulares({ destaque: true }),
          d.getEventos(),
          MURAL_LIGADO
            ? buscarFeed(categoria)
            : Promise.resolve<PaginaDoFeed>({ posts: [], proximo: null }),
        ])
      }
      deps={[categoria]}
    >
      {([banners, links, sobreaviso, celulares, eventos, feed]) => (
        <InicioConteudo
          user={user}
          categoria={categoria}
          feed={feed}
          banners={banners}
          links={links}
          sobreaviso={sobreaviso}
          celulares={celulares}
          eventos={eventos}
        />
      )}
    </ComDados>
  );
}

/** Início com o mural: a primeira página vem com a tela; "Ver mais publicações" busca as seguintes. */
function InicioConteudo({
  user,
  categoria,
  feed,
  ...resto
}: {
  user: SessionUser;
  categoria: PostCategoria | undefined;
  feed: PaginaDoFeed;
  banners: BannerDTO[];
  links: ExternalLinkDTO[];
  sobreaviso: SobreavisoDTO[];
  celulares: CelularDTO[];
  eventos: EventoDTO[];
}) {
  // As páginas seguintes ficam junto da primeira que as originou: se o mural for recarregado
  // (publicou, excluiu, trocou o filtro), a lista volta para a primeira página.
  const [mais, setMais] = useState<{
    feed: PaginaDoFeed;
    posts: PostDTO[];
    cursor: string | null | undefined;
  }>({ feed, posts: [], cursor: undefined });
  if (mais.feed !== feed) setMais({ feed, posts: [], cursor: undefined });
  const [carregando, setCarregando] = useState(false);
  const proximo = mais.feed === feed && mais.cursor !== undefined ? mais.cursor : feed.proximo;
  const vistos = new Set(feed.posts.map((p) => p.id));
  const posts = [...feed.posts, ...mais.posts.filter((p) => !vistos.has(p.id))];

  async function maisPublicacoes() {
    if (!proximo || carregando) return;
    setCarregando(true);
    try {
      const pagina = await buscarFeed(categoria, proximo);
      setMais((m) => ({ feed, posts: [...m.posts, ...pagina.posts], cursor: pagina.proximo }));
    } catch {
      toast('Não foi possível carregar mais publicações.', 'erro');
    } finally {
      setCarregando(false);
    }
  }

  return (
    <MuralHome
      mural={MURAL_LIGADO}
      user={user}
      posts={posts}
      categoria={categoria}
      maxTtlMonths={LIMITS.POST_MAX_TTL_MONTHS}
      depoisDaLista={
        proximo ? (
          <div className="flex justify-center pt-1">
            <Button variant="outline" onClick={() => void maisPublicacoes()} disabled={carregando}>
              {carregando ? 'Carregando…' : 'Ver mais publicações'}
            </Button>
          </div>
        ) : null
      }
      {...resto}
    />
  );
}

/** Uma publicação sozinha (o destino do "Copiar link"): /publicacoes/?id=<id>. */
export function PublicacaoTela() {
  const user = useSessao();
  const id = useSearchParams().get('id') ?? '';
  return (
    <ComDados carregar={() => buscarPublicacao(id)} deps={[id]}>
      {(post) => (
        <Container className="max-w-[904px]">
          <ButtonLink href="/#mural" variant="ghost" size="sm" className="self-start">
            <span aria-hidden>←</span> Voltar ao mural
          </ButtonLink>
          <h1 className="sr-only">Publicação de {post.autor.nome}</h1>
          <Timeline>
            <PostCard
              post={post}
              logado
              podeEditar={can(user.role, 'post:update:any')}
              podeExcluir={can(user.role, 'post:delete:any')}
              nomeUsuario={user.nome}
            />
          </Timeline>
        </Container>
      )}
    </ComDados>
  );
}

/** Criar publicação (só quem tem a permissão; o servidor confere de novo). */
export function NovaPublicacaoTela() {
  const user = useSessao();
  const sp = useSearchParams();
  const categoria = parseCategoria(param(sp, 'categoria')) ?? 'COMUNICADO';
  const pode = can(user.role, 'post:create');
  useEffect(() => {
    if (!pode) irPara('/sem-permissao');
  }, [pode]);
  if (!pode) return null;
  return (
    <PostComposerForm
      user={user}
      categoriaInicial={categoria}
      maxTtlMonths={LIMITS.POST_MAX_TTL_MONTHS}
      abrirFoto={param(sp, 'foto') === '1'}
    />
  );
}

export function RamaisTela() {
  const sp = useSearchParams();
  const unidade = parseUnidade(param(sp, 'unidade'));
  const q = textoParam(param(sp, 'q'));
  return (
    <ComDados
      carregar={() =>
        Promise.all([d.getRamais({ unidade }), d.getCelulares(), d.getSobreavisoVigente()])
      }
      deps={[unidade]}
    >
      {([ramais, celulares, sobreaviso]) => (
        <RamaisPagina
          ramais={ramais}
          celulares={celulares}
          sobreaviso={sobreaviso}
          unidade={unidade}
          q={q}
        />
      )}
    </ComDados>
  );
}

export function ConveniosTela() {
  const sp = useSearchParams();
  const user = useSessao();
  const status = parseStatus(param(sp, 'status'));
  const q = textoParam(param(sp, 'q'));
  return (
    <ComDados carregar={() => d.getConvenios({ status, q })} deps={[status, q]}>
      {(convenios) => (
        <ConveniosPagina
          convenios={convenios}
          status={status}
          q={q}
          podeCadastrar={can(user.role, 'directory:write')}
        />
      )}
    </ComDados>
  );
}

export function CorpoClinicoTela() {
  const sp = useSearchParams();
  const user = useSessao();
  const q = textoParam(param(sp, 'q'));
  const pedida = param(sp, 'especialidade');
  return (
    <ComDados
      carregar={async () => {
        const especialidades = await d.getEspecialidades();
        const esp = especialidades.find((e) => e === pedida);
        return { especialidades, esp, medicos: await d.getMedicos({ especialidade: esp, q }) };
      }}
      deps={[pedida, q]}
    >
      {({ especialidades, esp, medicos }) => (
        <CorpoClinicoPagina
          medicos={medicos}
          especialidades={especialidades}
          esp={esp}
          q={q}
          podeCadastrar={can(user.role, 'directory:write')}
        />
      )}
    </ComDados>
  );
}

export function EquipeTela({ equipe }: { equipe: Equipe }) {
  const user = useSessao();
  return (
    <ComDados carregar={() => d.getEquipe(equipe)} deps={[equipe]}>
      {(membros) => (
        <EquipePagina
          equipe={equipe}
          membros={membros}
          podeCadastrar={can(user.role, 'equipe:write')}
        />
      )}
    </ComDados>
  );
}

export function ServicosTela() {
  return (
    <ComDados carregar={() => Promise.all([d.getExternalLinks(), d.getRamais()])}>
      {([links, ramais]) => (
        <ServicosPagina
          links={links}
          ramalTi={ramais.find((r) => r.setor === 'Tecnologia da Informação')?.numero}
        />
      )}
    </ComDados>
  );
}

export function BuscaTela() {
  const sp = useSearchParams();
  const user = useSessao();
  const q = textoParam(param(sp, 'q')) ?? '';
  return (
    <ComDados carregar={() => d.buscar(q, user.role)} deps={[q]}>
      {(r) => <BuscaPagina q={q} r={r} logado />}
    </ComDados>
  );
}

export function PerfilTela() {
  return <PerfilPagina user={useSessao()} />;
}

/** Login: quem já entrou vai direto para dentro. */
export function LoginTela() {
  const sp = useSearchParams();
  const destino = caminhoInterno(param(sp, 'next')) ?? '/';
  const [pronto, setPronto] = useState<{ ramalTi?: string } | null>(null);
  useEffect(() => {
    let vivo = true;
    void (async () => {
      const user = await sessaoAtual().catch(() => null);
      if (user) return irPara(user.mustChangePassword ? '/trocar-senha' : destino);
      const r = await buscarDados<{ numero?: string }>('ramal-ti').catch(() => ({}) as never);
      if (vivo) setPronto({ ramalTi: r?.numero });
    })();
    return () => {
      vivo = false;
    };
  }, [destino]);
  if (!pronto) return null;
  return (
    <LoginForm
      next={destino}
      demo={false}
      ramalTi={pronto.ramalTi}
      saiuPorInatividade={sp.get('motivo') === 'inatividade'}
    />
  );
}

export function TrocarSenhaTela() {
  const [user, setUser] = useState<SessionUser | null>(null);
  useEffect(() => {
    void sessaoAtual().then((u) => (u ? setUser(u) : irPara('/login?next=/trocar-senha')));
  }, []);
  if (!user) return null;
  return <ChangePasswordForm obrigatoria={user.mustChangePassword} />;
}

export function MeusContatosTela() {
  const user = useSessao();
  return (
    <ComDados carregar={() => Promise.all([d.getMeusSobreavisos(), d.getCelulares()])}>
      {([sobreavisos, celulares]) => (
        <MeusContatosPagina euId={user.id} sobreavisos={sobreavisos} celulares={celulares} />
      )}
    </ComDados>
  );
}
