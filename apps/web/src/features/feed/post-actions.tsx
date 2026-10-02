'use client';

import { LIMITS, REACTION_LABEL, type ReactionTipo } from '@intranet/shared';
import { Check, Heart, Link2, type LucideIcon, MessageCircle, ThumbsUp } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useId, useState } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { inputClasses } from '@/components/ui/field';
import { cn } from '@/lib/cn';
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

/**
 * Resumo social + barra de ações (Curtir, Amei, Comentar, Copiar link).
 * Hoje otimista e local; na Fase 4 chama a API e recebe as contagens em tempo real.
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
  const [minha, setMinha] = useState(minhaReacao);
  const [pop, setPop] = useState<ReactionTipo | null>(null);
  const [comentando, setComentando] = useState(false);
  const [comentarios, setComentarios] = useState<string[]>([]);
  const [copiado, setCopiado] = useState(false);
  const campoId = useId();

  const contagem = { ...reacoes };
  if (minhaReacao) contagem[minhaReacao] -= 1;
  if (minha) contagem[minha] += 1;
  const totalReacoes = contagem.CURTIR + contagem.AMEI;
  const totalCom = totalComentarios + comentarios.length;
  const tiposComReacao = (['CURTIR', 'AMEI'] as const).filter((t) => contagem[t] > 0);

  function reagir(tipo: ReactionTipo) {
    setMinha((atual) => (atual === tipo ? null : tipo));
    setPop(tipo);
  }

  async function copiar() {
    if (!(await copiarLinkDoPost(postId))) return;
    setCopiado(true);
    window.setTimeout(() => setCopiado(false), 2000);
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

      {comentarios.length > 0 || comentando ? (
        <div className="flex flex-col gap-2.5 px-4 pb-4">
          {comentarios.map((c, i) => (
            <div key={i} className="flex animate-entrar items-start gap-2">
              <Avatar nome={nomeUsuario ?? 'Você'} size={32} tone="accent" />
              <p className="min-w-0 flex-1 rounded-[10px] bg-bg px-3 py-2 text-[13.5px] leading-5 text-text">
                <span className="block font-titulo text-[13px] font-bold">Você</span>
                {c}
              </p>
            </div>
          ))}
          {comentando ? (
            <form
              id={campoId}
              className="flex items-start gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const dados = new FormData(e.currentTarget);
                const texto = String(dados.get('comentario') ?? '').trim();
                if (!texto) return;
                setComentarios((l) => [...l, texto]);
                e.currentTarget.reset();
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
              <Button type="submit" size="sm" className="h-[42px] rounded-[20px] px-4">
                Enviar
              </Button>
            </form>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
