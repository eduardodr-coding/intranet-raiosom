'use client';

import {
  can,
  type CommentDTO,
  formatRelativo,
  LIMITS,
  REACTION_LABEL,
  type ReactionTipo,
} from '@intranet/shared';
import {
  Check,
  Heart,
  Link2,
  type LucideIcon,
  MessageCircle,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { inputClasses } from '@/components/ui/field';
import { toast } from '@/components/ui/toast';
import { cn } from '@/lib/cn';
import { useMuralApi } from '@/lib/cliente/mural';
import { useSessaoOpcional } from '@/lib/cliente/sessao';
import { copiarLinkDoPost } from './post-link';

const ICONE: Record<ReactionTipo, LucideIcon> = { CURTIR: ThumbsUp, AMEI: Heart };
/** Bolinha do resumo: preenchimento da marca, ícone em on-primary (AA nos dois temas). */
const BOLINHA: Record<ReactionTipo, string> = {
  CURTIR: 'bg-primary text-on-primary',
  AMEI: 'bg-danger-ink text-on-primary dark:bg-danger dark:text-bg',
};

const acao =
  'inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-control px-1 py-2.5 text-[13px] font-semibold text-muted transition-colors hover:bg-bg hover:text-text sm:gap-2 sm:text-[14px]';

function plural(n: number, um: string, varios: string) {
  return `${n} ${n === 1 ? um : varios}`;
}

/** Número que troca com um deslize curto quando muda (chave = valor). */
function Contador({ valor, children }: { valor: number; children: ReactNode }) {
  return (
    <span key={valor} className="inline-block animate-entrar [animation-duration:0.2s]">
      {children}
    </span>
  );
}

type Contagem = Record<ReactionTipo, number>;

/** Tira a reação antiga e põe a nova nas contagens (a tela responde antes do servidor). */
function ajustar(c: Contagem, antiga: ReactionTipo | null, nova: ReactionTipo | null): Contagem {
  const r = { ...c };
  if (antiga) r[antiga] = Math.max(0, r[antiga] - 1);
  if (nova) r[nova] += 1;
  return r;
}

/**
 * Resumo social + barra de ações (Curtir, Amei, Comentar, Copiar link).
 * No mural de verdade grava pela API (reações e comentários); no protótipo continua local.
 */
export function PostActions({
  postId,
  reacoes,
  minhaReacao,
  totalComentarios,
  logado,
  nomeUsuario,
}: {
  postId: string;
  reacoes: Record<ReactionTipo, number>;
  minhaReacao: ReactionTipo | null;
  totalComentarios: number;
  logado: boolean;
  nomeUsuario?: string;
}) {
  const api = useMuralApi();
  const eu = useSessaoOpcional();
  const [estado, setEstado] = useState({ reacoes, minha: minhaReacao });
  const [pop, setPop] = useState<ReactionTipo | null>(null);
  /** Número do último pedido de reação: a resposta de um pedido antigo é descartada. */
  const pedido = useRef(0);
  const [comentando, setComentando] = useState(false);
  /** Protótipo: só o que a pessoa escreveu nesta tela. */
  const [locais, setLocais] = useState<string[]>([]);
  /** Mural de verdade: os comentários que vieram do servidor (null = ainda não carregados). */
  const [lista, setLista] = useState<CommentDTO[] | null>(null);
  const [enviandoComentario, setEnviandoComentario] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const campoId = useId();

  // Mural de verdade: ao abrir os comentários, busca no servidor.
  useEffect(() => {
    if (!api || !comentando || lista !== null) return;
    let vivo = true;
    api.comentarios(postId).then(
      (c) => vivo && setLista(c),
      () => {
        if (vivo) toast('Não foi possível carregar os comentários.', 'erro');
      },
    );
    return () => {
      vivo = false;
    };
  }, [api, comentando, lista, postId]);

  const contagem = estado.reacoes;
  const minha = estado.minha;
  const totalReacoes = contagem.CURTIR + contagem.AMEI;
  const totalCom = api && lista ? lista.length : totalComentarios + locais.length;
  const tiposComReacao = (['CURTIR', 'AMEI'] as const).filter((t) => contagem[t] > 0);
  const podeModerar = !!eu && can(eu.role, 'comment:moderate');

  function reagir(tipo: ReactionTipo) {
    const anterior = estado;
    const nova = estado.minha === tipo ? null : tipo;
    setEstado((e) => ({ reacoes: ajustar(e.reacoes, e.minha, nova), minha: nova }));
    setPop(tipo);
    if (!api) return;
    const meu = ++pedido.current;
    api.reagir(postId, nova).then(
      (r) => {
        if (meu === pedido.current) setEstado({ reacoes: r.reacoes, minha: r.minhaReacao });
      },
      () => {
        if (meu !== pedido.current) return;
        setEstado(anterior);
        toast('Não foi possível registrar a reação. Tente de novo.', 'erro');
      },
    );
  }

  async function copiar() {
    if (!(await copiarLinkDoPost(postId))) return;
    setCopiado(true);
    window.setTimeout(() => setCopiado(false), 2000);
  }

  async function comentar(texto: string): Promise<boolean> {
    if (!api) {
      setLocais((l) => [...l, texto]);
      return true;
    }
    setEnviandoComentario(true);
    try {
      const c = await api.comentar(postId, texto);
      setLista((l) => [...(l ?? []), c]);
      return true;
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Não foi possível comentar.', 'erro');
      return false;
    } finally {
      setEnviandoComentario(false);
    }
  }

  async function apagar(c: CommentDTO) {
    try {
      await api?.apagarComentario(c.id);
      setLista((l) => (l ?? []).filter((x) => x.id !== c.id));
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Não foi possível apagar o comentário.', 'erro');
    }
  }

  const descricaoReacoes = tiposComReacao
    .map((t) => `${contagem[t]} ${REACTION_LABEL[t].toLowerCase()}`)
    .join(', ');

  return (
    <div className="flex flex-col">
      {totalReacoes > 0 || totalCom > 0 ? (
        <div className="flex items-center justify-between gap-3 px-4 pt-3 pb-2 text-[12.5px] text-muted">
          {totalReacoes > 0 ? (
            <p className="flex items-center gap-1.5" aria-label={`Reações: ${descricaoReacoes}`}>
              <span aria-hidden className="flex">
                {tiposComReacao.map((t, i) => {
                  const Icone = ICONE[t];
                  return (
                    <span
                      key={t}
                      className={cn(
                        'inline-flex size-[18px] items-center justify-center rounded-full ring-2 ring-surface',
                        BOLINHA[t],
                        i > 0 && '-ml-1',
                      )}
                    >
                      <Icone size={10} strokeWidth={2.6} className="fill-current" />
                    </span>
                  );
                })}
              </span>
              <span aria-hidden className="tabular-nums">
                <Contador valor={totalReacoes}>{totalReacoes}</Contador>
              </span>
            </p>
          ) : (
            <span />
          )}
          {totalCom > 0 ? (
            <button
              type="button"
              onClick={() => logado && setComentando(true)}
              className="tabular-nums hover:text-primary-ink hover:underline"
            >
              <Contador valor={totalCom}>{plural(totalCom, 'comentário', 'comentários')}</Contador>
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="mx-4 flex items-stretch gap-1 border-t border-border py-1">
        {(['CURTIR', 'AMEI'] as const).map((tipo) => {
          const Icone = ICONE[tipo];
          const ativo = minha === tipo;
          const conteudo = (
            <>
              <Icone
                size={18}
                aria-hidden
                key={ativo && pop === tipo ? 'pop' : 'parado'}
                className={cn('shrink-0', ativo && 'animate-pop fill-current')}
              />
              {REACTION_LABEL[tipo]}
            </>
          );
          return logado ? (
            <button
              key={tipo}
              type="button"
              aria-pressed={ativo}
              onClick={() => reagir(tipo)}
              className={cn(acao, ativo && 'text-primary-ink hover:text-primary-ink')}
            >
              {conteudo}
            </button>
          ) : (
            <Link key={tipo} href="/login?next=/" className={acao}>
              {conteudo}
            </Link>
          );
        })}
        {logado ? (
          <button
            type="button"
            aria-expanded={comentando}
            aria-controls={campoId}
            onClick={() => setComentando((v) => !v)}
            className={cn(acao, comentando && 'text-text')}
          >
            <MessageCircle size={18} aria-hidden className="shrink-0" /> Comentar
          </button>
        ) : (
          <Link href="/login?next=/" className={acao}>
            <MessageCircle size={18} aria-hidden className="shrink-0" /> Comentar
          </Link>
        )}
        <button type="button" onClick={copiar} className={acao}>
          {copiado ? (
            <Check size={18} aria-hidden className="shrink-0 animate-pop text-success-ink" />
          ) : (
            <Link2 size={18} aria-hidden className="shrink-0" />
          )}
          <span aria-live="polite" className="truncate">
            {copiado ? (
              'Copiado'
            ) : (
              <>
                <span className="hidden sm:inline">Copiar link</span>
                <span className="sm:hidden">Link</span>
              </>
            )}
          </span>
        </button>
      </div>

      {locais.length > 0 || lista?.length || comentando ? (
        <div className="flex flex-col gap-2.5 px-4 pb-4">
          {locais.map((c, i) => (
            <div key={i} className="flex animate-entrar items-start gap-2">
              <Avatar nome={nomeUsuario ?? 'Você'} size={32} tone="accent" />
              <p className="min-w-0 flex-1 rounded-[10px] bg-bg px-3 py-2 text-[13.5px] leading-5 text-text">
                <span className="block font-titulo text-[13px] font-bold">Você</span>
                {c}
              </p>
            </div>
          ))}
          {api && comentando && lista === null ? (
            <p className="text-[13px] text-muted">Carregando comentários…</p>
          ) : null}
          {(lista ?? []).map((c) => (
            <div key={c.id} className="group/com flex animate-entrar items-start gap-2">
              <Avatar nome={c.autor.nome} src={c.autor.avatarUrl} size={32} />
              <div className="min-w-0 flex-1 rounded-[10px] bg-bg px-3 py-2 text-[13.5px] leading-5 text-text">
                <p className="flex items-baseline gap-2">
                  <span className="font-titulo text-[13px] font-bold">{c.autor.nome}</span>
                  <time dateTime={c.createdAt} className="text-[11.5px] text-muted">
                    {formatRelativo(c.createdAt)}
                  </time>
                  {eu && (c.autor.id === eu.id || podeModerar) ? (
                    <button
                      type="button"
                      onClick={() => void apagar(c)}
                      aria-label="Apagar comentário"
                      title="Apagar comentário"
                      className="ml-auto inline-flex size-6 items-center justify-center rounded-full text-muted opacity-0 group-hover/com:opacity-100 hover:bg-surface hover:text-danger-ink focus-visible:opacity-100 pointer-coarse:opacity-100"
                    >
                      <Trash2 size={13} aria-hidden />
                    </button>
                  ) : null}
                </p>
                <p className="break-words whitespace-pre-line">{c.conteudo}</p>
              </div>
            </div>
          ))}
          {comentando ? (
            <form
              id={campoId}
              className="flex items-start gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const texto = String(new FormData(form).get('comentario') ?? '').trim();
                if (!texto || enviandoComentario) return;
                if (await comentar(texto)) form.reset();
              }}
            >
              <label htmlFor={`${campoId}-texto`} className="sr-only">
                Escreva um comentário
              </label>
              <textarea
                id={`${campoId}-texto`}
                name="comentario"
                rows={1}
                maxLength={LIMITS.COMMENT_MAX_LENGTH}
                placeholder="Escreva um comentário"
                className={cn(inputClasses, 'min-h-[42px] resize-y rounded-[20px] px-4 py-2.5')}
              />
              <Button
                type="submit"
                size="sm"
                disabled={enviandoComentario}
                className="h-[42px] rounded-[20px] px-4"
              >
                Enviar
              </Button>
            </form>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
