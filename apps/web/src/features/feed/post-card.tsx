import { formatDataEvento, formatRelativo, type PostDTO } from '@intranet/shared';
import Image from 'next/image';
import { Avatar } from '@/components/ui/avatar';
import { Badge, TONE_PONTO } from '@/components/ui/badge';
import { cn } from '@/lib/cn';
import { CATEGORIA_TOM, POST_CATEGORIA_LABEL } from './categoria';
import { Linkify } from './linkify';
import { PostActions } from './post-actions';

/**
 * Item da linha do tempo do mural. No desktop, a data fica numa coluna em mono à esquerda
 * e um marcador colorido pela categoria marca o ponto na linha vertical.
 */
export function PostCard({
  post,
  logado,
  indice = 0,
}: {
  post: PostDTO;
  logado: boolean;
  indice?: number;
}) {
  const quando = formatRelativo(post.publishedAt);
  const { dia, mes } = formatDataEvento(post.publishedAt);
  const tom = CATEGORIA_TOM[post.categoria];

  return (
    <li
      className="relative grid animate-rise gap-x-6 lg:grid-cols-[76px_minmax(0,1fr)]"
      style={{ animationDelay: `${Math.min(indice, 6) * 70}ms` }}
    >
      <div aria-hidden className="hidden pt-5 text-right font-mono lg:block">
        <p className="text-[20px] leading-none font-semibold text-text">{dia}</p>
        <p className="mt-1 text-[10px] tracking-[0.12em] text-muted">{mes}</p>
        <p className="mt-2 text-[10.5px] text-accent-ink">{quando}</p>
      </div>

      <article
        aria-labelledby={`post-${post.id}-autor`}
        className="relative flex flex-col gap-3.5 rounded-card border border-border bg-surface p-4 transition-shadow duration-300 hover:shadow-[0_10px_30px_-18px_rgb(0_0_0/0.35)] lg:p-5"
      >
        {/* marcador na linha do tempo */}
        <span
          aria-hidden
          className={cn(
            'absolute top-6 -left-[18px] hidden size-[11px] rounded-full ring-4 ring-bg lg:block',
            TONE_PONTO[tom],
          )}
        />

        <header className="flex items-center gap-3">
          <Avatar nome={post.autor.nome} sigla={post.autor.sigla} size={38} />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p
              id={`post-${post.id}-autor`}
              className="truncate text-[14.5px] font-semibold text-text"
            >
              {post.autor.nome}
            </p>
            <p className="truncate text-[12px] text-muted">
              <span className="lg:hidden">
                {post.autor.subtituloCurto} · <time dateTime={post.publishedAt}>{quando}</time>
              </span>
              <span className="hidden lg:inline">{post.autor.subtitulo}</span>
            </p>
          </div>
          <Badge tone={tom}>{POST_CATEGORIA_LABEL[post.categoria]}</Badge>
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
                className="max-h-[360px] w-full rounded-[4px] object-cover"
              />
            ))}
          </div>
        ) : null}

        {post.mencoes.length > 0 ? (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {post.mencoes.map((p) => (
              <li key={p.id} className="flex items-center gap-2.5 rounded-[4px] bg-bg p-2.5">
                <Avatar nome={p.nome} size={34} tone="accent" />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-[13px] font-semibold text-text">{p.nome}</span>
                  <span className="truncate text-[11.5px] text-muted">{p.cargo ?? p.setor}</span>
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

/** Lista com a linha vertical da linha do tempo (desktop). */
export function Timeline({ children }: { children: React.ReactNode }) {
  return (
    <ol className="relative flex flex-col gap-4 lg:gap-5 lg:before:absolute lg:before:top-3 lg:before:bottom-3 lg:before:left-[87.5px] lg:before:w-px lg:before:bg-border">
      {children}
    </ol>
  );
}
