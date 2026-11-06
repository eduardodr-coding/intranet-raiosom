import { formatData, formatRelativo, type PostDTO } from '@intranet/shared';
import { Globe } from 'lucide-react';
import type { ReactNode } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { cartao } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { CATEGORIA_ICONE, CATEGORIA_TOM, POST_CATEGORIA_LABEL } from './categoria';
import { PostActions } from './post-actions';
import { PostMedia } from './post-media';
import { PostMenu } from './post-menu';
import { TextoExpansivel } from './texto-expansivel';

const SELO: Record<(typeof CATEGORIA_TOM)[keyof typeof CATEGORIA_TOM], string> = {
  primary: 'bg-primary-soft text-primary-ink',
  accent: 'bg-accent-soft text-accent-ink',
  success: 'bg-success-soft text-success-ink',
  warning: 'bg-warning-soft text-warning-ink',
  danger: 'bg-danger-soft text-danger-ink',
};

/** "2 h" -> "há 2 h"; "agora", "ontem" e datas ficam como estão. */
function quando(iso: string): string {
  const r = formatRelativo(iso);
  return /^\d/.test(r) && !r.includes('/') ? `há ${r}` : r;
}

/**
 * Publicação do mural na anatomia de feed: cabeçalho (autor, tempo, público, menu,
 * categoria), texto em 3 linhas com "…mais", mídia, menções, resumo social e ações.
 */
export function PostCard({
  post,
  logado,
  indice = 0,
  podeEditar = false,
  podeExcluir = false,
  nomeUsuario,
}: {
  post: PostDTO;
  logado: boolean;
  indice?: number;
  podeEditar?: boolean;
  podeExcluir?: boolean;
  nomeUsuario?: string;
}) {
  const Icone = CATEGORIA_ICONE[post.categoria];
  const autorId = `post-${post.id}-autor`;
  return (
    <li
      // Entrada escalonada: 50ms por post, até o sexto.
      style={{ animationDelay: `${Math.min(indice, 6) * 50}ms` }}
      className="animate-entrar-post"
    >
      <article aria-labelledby={autorId} className={cn(cartao, 'group/post flex elevar flex-col')}>
        <header className="flex items-start gap-3 px-4 pt-4">
          {/* A órbita do logo: anel cinza-azulado em volta do autor no hover do post. */}
          <Avatar
            nome={post.autor.nome}
            src={post.autor.avatarUrl}
            sigla={post.autor.sigla}
            size={48}
            className="ring-2 ring-transparent ring-offset-2 ring-offset-surface transition-[box-shadow] duration-200 group-hover/post:ring-accent"
          />
          <div className="flex min-w-0 flex-1 flex-col leading-tight">
            <p id={autorId} className="truncate font-titulo text-[15px] font-semibold text-text">
              {post.autor.nome}
            </p>
            {post.autor.subtitulo ? (
              <p className="mt-0.5 truncate text-[12.5px] text-muted">{post.autor.subtitulo}</p>
            ) : null}
            <p className="mt-1 flex items-center gap-1 text-[12px] text-muted">
              <time dateTime={post.publishedAt} title={formatData(post.publishedAt)}>
                {quando(post.publishedAt)}
              </time>
              <span aria-hidden>·</span>
              <Globe size={12} aria-hidden />
              <span className="sr-only">Visível para toda a clínica</span>
              <span
                className={cn(
                  'ml-1.5 inline-flex items-center gap-1 rounded-full py-0.5 pr-2 pl-1.5 text-[11.5px] font-semibold',
                  SELO[CATEGORIA_TOM[post.categoria]],
                )}
              >
                <Icone size={12} aria-hidden />
                {POST_CATEGORIA_LABEL[post.categoria]}
              </span>
            </p>
          </div>
          <PostMenu
            postId={post.id}
            podeEditar={podeEditar || !!post.souAutor}
            podeExcluir={podeExcluir || !!post.souAutor}
            conteudo={post.conteudo}
          />
        </header>

        <TextoExpansivel
          texto={post.conteudo}
          className="px-4 pt-3 text-[14.5px] leading-[1.6] text-text"
        />

        {post.media.length > 0 ? (
          <div className="px-4 pt-3">
            <PostMedia media={post.media} prioritaria={indice < 3} />
          </div>
        ) : null}

        {post.mencoes.length > 0 ? (
          <ul
            aria-label="Pessoas citadas"
            className="grid grid-cols-1 gap-2 px-4 pt-3 sm:grid-cols-2"
          >
            {post.mencoes.map((p) => (
              <li
                key={p.id}
                className="flex items-center gap-2.5 rounded-[10px] border border-border bg-bg/60 p-2.5"
              >
                <Avatar nome={p.nome} src={p.avatarUrl} size={36} />
                <span className="flex min-w-0 flex-col leading-tight">
                  <span className="truncate font-titulo text-[13.5px] font-bold text-text">
                    {p.nome}
                  </span>
                  <span className="truncate text-[12px] text-muted">
                    {[p.cargo, p.setor].filter(Boolean).join(' · ')}
                  </span>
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
          nomeUsuario={nomeUsuario}
        />
      </article>
    </li>
  );
}

/** Lista de publicações. */
export function Timeline({ children }: { children: ReactNode }) {
  return <ol className="flex flex-col gap-3">{children}</ol>;
}
