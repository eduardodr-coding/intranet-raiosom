import { formatRelativo, type PostDTO } from '@intranet/shared';
import Image from 'next/image';
import type { ReactNode } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/cn';
import { CATEGORIA_TOM, POST_CATEGORIA_LABEL } from './categoria';
import { Linkify } from './linkify';
import { PostActions } from './post-actions';

/** Publicação do mural. */
export function PostCard({ post, logado }: { post: PostDTO; logado: boolean; indice?: number }) {
  const quando = formatRelativo(post.publishedAt);
  return (
    <li>
      <article
        aria-labelledby={`post-${post.id}-autor`}
        className="flex animate-entrar flex-col gap-3 rounded-card border border-border bg-surface p-4 lg:p-5"
      >
        <header className="flex items-center gap-3">
          <Avatar nome={post.autor.nome} sigla={post.autor.sigla} size={40} />
          <div className="flex min-w-0 flex-1 flex-col">
            <p
              id={`post-${post.id}-autor`}
              className="truncate text-[14px] font-semibold text-text"
            >
              {post.autor.nome}
            </p>
            <p className="truncate text-[12px] text-muted">
              {post.autor.subtitulo} · <time dateTime={post.publishedAt}>{quando}</time>
            </p>
          </div>
          <Badge tone={CATEGORIA_TOM[post.categoria]}>{POST_CATEGORIA_LABEL[post.categoria]}</Badge>
        </header>

        <p className="text-[15px] leading-[1.6] whitespace-pre-line text-text">
          <Linkify texto={post.conteudo} />
        </p>

        {post.media.length > 0 ? (
          <div className={cn('grid gap-2', post.media.length > 1 && 'grid-cols-2')}>
            {post.media.map((m) => (
              <Image
                key={m.id}
                src={m.url}
                alt={m.alt}
                width={m.width}
                height={m.height}
                sizes="(min-width: 1280px) 760px, 100vw"
                className="max-h-[360px] w-full rounded-[8px] object-cover"
              />
            ))}
          </div>
        ) : null}

        {post.mencoes.length > 0 ? (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {post.mencoes.map((p) => (
              <li key={p.id} className="flex items-center gap-2.5 rounded-[8px] bg-bg p-2.5">
                <Avatar nome={p.nome} size={32} />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-[13px] font-medium text-text">{p.nome}</span>
                  <span className="truncate text-[12px] text-muted">{p.cargo ?? p.setor}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : null}

        <PostActions
          postId={post.id}
          reacoes={post.reacoes}
          minhaReacao={post.minhaReacao}
          totalComentarios={post.totalComentarios}
          logado={logado}
        />
      </article>
    </li>
  );
}

/** Lista de publicações. */
export function Timeline({ children }: { children: ReactNode }) {
  return <ol className="flex flex-col gap-3 lg:gap-4">{children}</ol>;
}
