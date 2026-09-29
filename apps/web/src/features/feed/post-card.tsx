import { formatRelativo, type PostDTO } from '@intranet/shared';
import Image from 'next/image';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/cn';
import { CATEGORIA_TOM, POST_CATEGORIA_LABEL } from './categoria';
import { Linkify } from './linkify';
import { PostActions } from './post-actions';

/** Publicação do mural (Figma: card "Post", desktop 20px de respiro, mobile 16px). */
export function PostCard({ post, logado }: { post: PostDTO; logado: boolean }) {
  const quando = formatRelativo(post.publishedAt);
  return (
    <article
      aria-labelledby={`post-${post.id}-autor`}
      className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4 lg:gap-3.5 lg:p-5"
    >
      <header className="flex items-center gap-2.5 lg:gap-3">
        <Avatar
          nome={post.autor.nome}
          sigla={post.autor.sigla}
          sizeClassName="size-10 text-[14px] lg:size-11 lg:text-[16px]"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 leading-[normal]">
          <p
            id={`post-${post.id}-autor`}
            className="truncate text-[14px] font-semibold text-text lg:text-[15px]"
          >
            {post.autor.nome}
          </p>
          <p className="truncate text-[11px] text-muted lg:text-[12px]">
            <span className="lg:hidden">{post.autor.subtituloCurto}</span>
            <span className="hidden lg:inline">{post.autor.subtitulo}</span>
            {' · '}
            <time dateTime={post.publishedAt}>{quando}</time>
          </p>
        </div>
        <Badge tone={CATEGORIA_TOM[post.categoria]}>{POST_CATEGORIA_LABEL[post.categoria]}</Badge>
      </header>

      <p className="text-[14px] leading-[21px] whitespace-pre-line text-text lg:text-[15px] lg:leading-[23px]">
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
              unoptimized={m.url.endsWith('.svg')}
              sizes="(min-width: 1280px) 816px, 100vw"
              className={cn(
                'h-[150px] w-full rounded-[10px] object-cover lg:h-[240px]',
                // Placeholders têm texto à esquerda; fotos reais ficam centralizadas.
                m.url.endsWith('.svg') && 'object-left',
              )}
            />
          ))}
        </div>
      ) : null}

      {post.mencoes.length > 0 ? (
        <ul className="flex gap-2 lg:gap-3">
          {post.mencoes.map((p) => (
            <li
              key={p.id}
              className="flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-[10px] bg-accent-soft px-1.5 py-3 text-center leading-[normal] lg:gap-2 lg:p-4"
            >
              <Avatar
                nome={p.nome}
                tone="accent"
                sizeClassName="size-10 text-[14px] lg:size-12 lg:text-[17px]"
              />
              <span className="w-full truncate text-[12px] font-semibold text-text lg:text-[14px]">
                {p.nome}
              </span>
              <span className="w-full truncate text-[10px] text-muted lg:text-[12px]">
                {p.cargo ?? p.setor}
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
  );
}
