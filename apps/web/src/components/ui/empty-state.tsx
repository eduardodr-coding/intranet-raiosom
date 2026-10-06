import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function EmptyState({
  titulo,
  descricao,
  acao,
  icone,
  nivel = 'p',
  className,
}: {
  titulo: string;
  descricao?: ReactNode;
  acao?: ReactNode;
  icone?: ReactNode;
  /** h1 quando o estado vazio é a página inteira (404, erro, sem permissão). */
  nivel?: 'p' | 'h1' | 'h2';
  className?: string;
}) {
  const Titulo = nivel;
  return (
    <div
      className={cn(
        'flex animate-entrar flex-col items-center gap-2 rounded-card border border-border bg-surface px-6 py-14 text-center shadow-card',
        className,
      )}
    >
      {icone ? (
        <span className="mb-2 inline-flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary-ink ring-8 ring-primary-soft/40">
          {icone}
        </span>
      ) : null}
      <Titulo className="font-titulo text-[16px] font-bold text-text">{titulo}</Titulo>
      {descricao ? (
        <p className="max-w-md text-[14px] leading-relaxed text-balance text-muted">{descricao}</p>
      ) : null}
      {acao ? <div className="mt-3">{acao}</div> : null}
    </div>
  );
}
