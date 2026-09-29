'use client';

import { LIMITS, REACTION_LABEL, type ReactionTipo } from '@intranet/shared';
import { Heart, Link2, MessageCircle, ThumbsUp } from 'lucide-react';
import Link from 'next/link';
import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { inputClasses } from '@/components/ui/field';
import { cn } from '@/lib/cn';

const acao =
  'inline-flex items-center gap-1.5 rounded-[6px] px-2 py-[5px] text-[12px] leading-[normal] font-semibold text-muted transition-colors hover:bg-bg hover:text-text lg:px-2.5 lg:py-1.5 lg:text-[13px]';

function plural(n: number, um: string, varios: string) {
  return `${n} ${n === 1 ? um : varios}`;
}

/**
 * Rodapé do post: contagens + Curtir/Amei, Comentar e Compartilhar (copiar link).
 * Hoje otimista e local; na Fase 4 chama a API e recebe as contagens em tempo real via Socket.IO.
 */
export function PostActions({
  postId,
  reacoes,
  minhaReacao,
  totalComentarios,
  logado,
}: {
  postId: string;
  reacoes: Record<ReactionTipo, number>;
  minhaReacao: ReactionTipo | null;
  totalComentarios: number;
  logado: boolean;
}) {
  const [minha, setMinha] = useState(minhaReacao);
  const [comentando, setComentando] = useState(false);
  const [comentarios, setComentarios] = useState<string[]>([]);
  const [copiado, setCopiado] = useState(false);
  const campoId = useId();

  const contagem = { ...reacoes };
  if (minhaReacao) contagem[minhaReacao] -= 1;
  if (minha) contagem[minha] += 1;
  const totalCom = totalComentarios + comentarios.length;

  const reagir = (tipo: ReactionTipo) => setMinha((atual) => (atual === tipo ? null : tipo));

  async function compartilhar() {
    await navigator.clipboard?.writeText(`${window.location.origin}/publicacoes/${postId}`);
    setCopiado(true);
    window.setTimeout(() => setCopiado(false), 2000);
  }

  const resumo = [
    contagem.CURTIR > 0 && plural(contagem.CURTIR, 'curtida', 'curtidas'),
    contagem.AMEI > 0 && `${contagem.AMEI} amei`,
    totalCom > 0 && plural(totalCom, 'comentário', 'comentários'),
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5 lg:pt-3">
        <p className="min-w-0 truncate text-[11px] text-muted lg:text-[12px]">
          {resumo.join(' · ')}
        </p>
        <div className="flex shrink-0 items-center gap-0.5 lg:gap-1">
          {logado ? (
            <div className="group relative">
              <button
                type="button"
                aria-pressed={minha !== null}
                onClick={() => reagir(minha ?? 'CURTIR')}
                className={cn(acao, minha && 'text-primary-ink')}
              >
                {minha === 'AMEI' ? (
                  <Heart size={15} aria-hidden className="fill-current" />
                ) : (
                  <ThumbsUp size={15} aria-hidden className={cn(minha && 'fill-current')} />
                )}
                {minha ? REACTION_LABEL[minha] : 'Curtir'}
              </button>
              {/* Seletor de reação ao passar o mouse ou focar (estilo LinkedIn) */}
              <div
                role="group"
                aria-label="Escolher reação"
                className="absolute bottom-full left-0 z-10 hidden gap-1 rounded-full border border-border bg-surface p-1 shadow-md group-focus-within:flex group-hover:flex"
              >
                {(['CURTIR', 'AMEI'] as const).map((tipo) => (
                  <button
                    key={tipo}
                    type="button"
                    aria-label={REACTION_LABEL[tipo]}
                    aria-pressed={minha === tipo}
                    onClick={() => reagir(tipo)}
                    className={cn(
                      'inline-flex size-8 items-center justify-center rounded-full hover:bg-bg',
                      minha === tipo ? 'text-primary-ink' : 'text-muted',
                    )}
                  >
                    {tipo === 'AMEI' ? (
                      <Heart size={16} aria-hidden />
                    ) : (
                      <ThumbsUp size={16} aria-hidden />
                    )}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <Link href="/login?next=/" className={acao}>
              <ThumbsUp size={15} aria-hidden />
              Curtir
            </Link>
          )}
          {logado ? (
            <button
              type="button"
              aria-expanded={comentando}
              aria-controls={campoId}
              onClick={() => setComentando((v) => !v)}
              className={acao}
            >
              <MessageCircle size={15} aria-hidden /> Comentar
            </button>
          ) : (
            <Link href="/login?next=/" className={acao}>
              <MessageCircle size={15} aria-hidden /> Comentar
            </Link>
          )}
          <button
            type="button"
            onClick={compartilhar}
            className={cn(acao, 'hidden lg:inline-flex')}
          >
            <Link2 size={15} aria-hidden />
            <span aria-live="polite">{copiado ? 'Link copiado' : 'Compartilhar'}</span>
          </button>
        </div>
      </div>

      {comentarios.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {comentarios.map((c, i) => (
            <li key={i} className="rounded-[10px] bg-bg px-3 py-2 text-[13px] leading-5 text-text">
              <span className="font-semibold">Você: </span>
              {c}
            </li>
          ))}
        </ul>
      ) : null}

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
            rows={2}
            maxLength={LIMITS.COMMENT_MAX_LENGTH}
            placeholder="Escreva um comentário"
            className={cn(inputClasses, 'min-h-[44px] resize-y py-2.5')}
          />
          <Button type="submit" size="sm" className="py-3">
            Enviar
          </Button>
        </form>
      ) : null}
    </div>
  );
}
