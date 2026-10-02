import 'server-only';
import {
  type BannerDTO,
  type CelularDTO,
  type ConvenioDTO,
  type ConvenioStatus,
  type ConversationSummaryDTO,
  type EventoDTO,
  type ExternalLinkDTO,
  LIMITS,
  type MedicoDTO,
  type MessageDTO,
  normalizarBusca,
  type PessoaDTO,
  type PostCategoria,
  type PostDTO,
  type PublicConfigDTO,
  type RamalDTO,
  type SearchResultsDTO,
  type SetorDTO,
  type SobreavisoDTO,
  type Unidade,
  type UserAdminDTO,
} from '@intranet/shared';
import { cache } from 'react';
import { isDemo } from '../demo';
import { DemoSource } from './demo-source';

/*
 * Camada de dados do front. As páginas só conversam com estas funções.
 * Hoje: modo demonstração (fixtures) ou vazio. Fase 2+: chamadas à API com o
 * cookie de sessão repassado, mantendo as mesmas assinaturas.
 */

const fonte = cache((): DemoSource | null => (isDemo() ? new DemoSource() : null));

const contem = (texto: string | null | undefined, termo: string) =>
  !!texto && normalizarBusca(texto).includes(termo);

export async function getPublicConfig(): Promise<PublicConfigDTO> {
  return {
    postMaxTtlDays: Number(process.env.POST_MAX_TTL_DAYS ?? LIMITS.POST_MAX_TTL_DAYS),
    chatRetentionDays: Number(process.env.CHAT_RETENTION_DAYS ?? LIMITS.CHAT_RETENTION_DAYS),
  };
}

export async function getExternalLinks(): Promise<ExternalLinkDTO[]> {
  return fonte()?.externalLinks() ?? [];
}

export async function getBanners(): Promise<BannerDTO[]> {
  return fonte()?.banners() ?? [];
}

export async function getFeed(opts: {
  categoria?: PostCategoria;
  viewerUsername: string | null;
}): Promise<PostDTO[]> {
  const posts = fonte()?.posts(opts.viewerUsername) ?? [];
  return opts.categoria ? posts.filter((p) => p.categoria === opts.categoria) : posts;
}

export async function getSobreavisoVigente(): Promise<SobreavisoDTO[]> {
  return fonte()?.sobreavisoVigente() ?? [];
}

export async function getCelulares(opts: { destaque?: boolean } = {}): Promise<CelularDTO[]> {
  const todos = fonte()?.celulares() ?? [];
  return opts.destaque ? todos.filter((c) => c.destaque) : todos;
}

export async function getRamais(
  opts: { destaque?: boolean; unidade?: Unidade; q?: string } = {},
): Promise<RamalDTO[]> {
  const termo = normalizarBusca(opts.q ?? '');
  const lista = (fonte()?.ramais() ?? []).filter(
    (r) =>
      (!opts.destaque || r.destaque) &&
      (!opts.unidade || r.unidade === opts.unidade) &&
      (!termo || contem(r.setor, termo) || r.numero.includes(termo)),
  );
  // "Ramais mais usados" da home seguem a ordem numérica (Figma); a página usa a ordem cadastrada.
  return opts.destaque ? lista.sort((a, b) => a.numero.localeCompare(b.numero)) : lista;
}

export async function getEventos(): Promise<EventoDTO[]> {
  return (fonte()?.eventos() ?? []).slice(0, 3);
}

export async function getConvenios(
  opts: { status?: ConvenioStatus; q?: string } = {},
): Promise<ConvenioDTO[]> {
  const termo = normalizarBusca(opts.q ?? '');
  return (fonte()?.convenios() ?? []).filter(
    (c) =>
      (!opts.status || c.status === opts.status) &&
      (!termo ||
        contem(c.nome, termo) ||
        contem(c.sigla, termo) ||
        contem(c.examesCobertos, termo)),
  );
}

export async function getMedicos(
  opts: { especialidade?: string; q?: string } = {},
): Promise<MedicoDTO[]> {
  const termo = normalizarBusca(opts.q ?? '');
  const esp = opts.especialidade ? normalizarBusca(opts.especialidade) : '';
  return (fonte()?.medicos() ?? []).filter(
    (m) =>
      (!esp || normalizarBusca(m.especialidade).startsWith(esp)) &&
      (!termo || contem(m.nome, termo) || contem(m.especialidade, termo)),
  );
}

/** Filtros de especialidade exibidos como chips (derivados do cadastro). */
export async function getEspecialidades(): Promise<string[]> {
  const nomes = (fonte()?.medicos() ?? []).map((m) => m.especialidade.split(' ')[0]!);
  return [...new Set(nomes)].sort((a, b) => a.localeCompare(b));
}

export async function getSetores(): Promise<SetorDTO[]> {
  return fonte()?.setores() ?? [];
}

export async function getUsuariosAdmin(): Promise<UserAdminDTO[]> {
  return fonte()?.usuariosAdmin() ?? [];
}

/** Lista de pessoas: só exposta dentro do chat (decisão: Funcionário vê usuários apenas no chat). */
export async function getPessoasDoChat(): Promise<PessoaDTO[]> {
  return fonte()?.pessoas() ?? [];
}

export async function getConversas(username: string): Promise<ConversationSummaryDTO[]> {
  return fonte()?.conversas(username) ?? [];
}

export async function getConversa(
  username: string,
  conversaId: string,
): Promise<{
  resumo: ConversationSummaryDTO;
  mensagens: MessageDTO[];
  membros: PessoaDTO[];
} | null> {
  return fonte()?.conversa(username, conversaId) ?? null;
}

/** Busca global. Não inclui usuários: a lista de pessoas só aparece no chat. */
export async function buscar(q: string, viewerUsername: string | null): Promise<SearchResultsDTO> {
  const termo = normalizarBusca(q);
  if (termo.length < 2) {
    return { termo: q, posts: [], convenios: [], medicos: [], ramais: [], sistemas: [] };
  }
  const [posts, convenios, medicos, ramais, links] = await Promise.all([
    getFeed({ viewerUsername }),
    getConvenios({ q }),
    getMedicos({ q }),
    getRamais({ q }),
    getExternalLinks(),
  ]);
  return {
    termo: q,
    posts: posts.filter((p) => contem(p.conteudo, termo) || contem(p.autor.nome, termo)),
    convenios,
    medicos,
    ramais,
    sistemas: links.filter(
      (l) =>
        l.url && [l.titulo, l.tituloCurto, l.resumo, l.descricao].some((t) => contem(t, termo)),
    ),
  };
}
