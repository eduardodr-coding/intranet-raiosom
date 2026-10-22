'use client';

import type { CommentDTO, PostCategoria, PostDTO, ReactionTipo } from '@intranet/shared';
import { createContext, useContext } from 'react';
import { buscarDados, enviarAcao } from './api';

/*
 * Mural no site em páginas prontas: as mesmas telas do protótipo, gravando de verdade pela API em
 * PHP. As telas usam `useMuralApi()`: sem ele (modo demonstração) tudo continua só na tela.
 */
export interface ApiMural {
  reagir: (
    postId: string,
    tipo: ReactionTipo | null,
  ) => Promise<{ reacoes: Record<ReactionTipo, number>; minhaReacao: ReactionTipo | null }>;
  comentarios: (postId: string) => Promise<CommentDTO[]>;
  comentar: (postId: string, conteudo: string) => Promise<CommentDTO>;
  apagarComentario: (id: string) => Promise<void>;
  editar: (postId: string, conteudo: string) => Promise<void>;
  excluir: (postId: string) => Promise<void>;
}

async function ok<T extends { erro?: string }>(p: Promise<T>): Promise<T> {
  const r = await p;
  if (r.erro) throw new Error(r.erro);
  return r;
}

export const apiDoMural: ApiMural = {
  reagir: (postId, tipo) =>
    ok(
      enviarAcao<{
        erro?: string;
        reacoes: Record<ReactionTipo, number>;
        minhaReacao: ReactionTipo | null;
      }>('mural-reagir', { id: postId, tipo }),
    ),
  comentarios: (postId) => buscarDados<CommentDTO[]>('mural-comentarios', { id: postId }),
  comentar: async (postId, conteudo) =>
    (
      await ok(
        enviarAcao<{ erro?: string; comentario: CommentDTO }>('mural-comentar', {
          id: postId,
          conteudo,
        }),
      )
    ).comentario,
  apagarComentario: async (id) => {
    await ok(enviarAcao<{ erro?: string }>('mural-comentario-apagar', { id }));
  },
  editar: async (postId, conteudo) => {
    await ok(enviarAcao<{ erro?: string }>('mural-editar', { id: postId, conteudo }));
  },
  excluir: async (postId) => {
    await ok(enviarAcao<{ erro?: string }>('mural-excluir', { id: postId }));
  },
};

/** Presente só no site de verdade; o protótipo não tem. */
export const MuralApiContext = createContext<ApiMural | null>(null);
export const useMuralApi = () => useContext(MuralApiContext);

export interface PaginaDoFeed {
  posts: PostDTO[];
  proximo: string | null;
}

export const buscarFeed = (categoria: PostCategoria | undefined, antes?: string) =>
  buscarDados<PaginaDoFeed>('mural-feed', { categoria, antes });

export const buscarPublicacao = (id: string) => buscarDados<PostDTO>('mural-post', { id });
