'use client';

import {
  type ConversationSummaryDTO,
  formatHoraConversa,
  normalizarBusca,
  type PessoaDTO,
  type SessionUser,
  type SetorDTO,
} from '@intranet/shared';
import Link from 'next/link';
import { useState } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { inputClasses } from '@/components/ui/field';
import { cn } from '@/lib/cn';
import { NewConversationDialog } from './new-conversation-dialog';

function previa(c: ConversationSummaryDTO, userId: string): string {
  const u = c.ultimaMensagem;
  if (!u) return 'Nenhuma mensagem ainda';
  if (u.autorId === userId) return `Você: ${u.texto}`;
  return c.tipo === 'GROUP' ? `${u.autorNome.split(' ')[0]}: ${u.texto}` : u.texto;
}

/** Lista de conversas (Figma D/Chat coluna de 340px e M/Chat). */
export function ConversationList({
  user,
  conversas,
  ativaId,
  pessoas,
  setores,
  podeCriarGrupo,
  className,
}: {
  user: SessionUser;
  conversas: ConversationSummaryDTO[];
  ativaId?: string;
  pessoas: PessoaDTO[];
  setores: SetorDTO[];
  podeCriarGrupo: boolean;
  className?: string;
}) {
  const [filtro, setFiltro] = useState('');
  const [nova, setNova] = useState(false);
  const termo = normalizarBusca(filtro);
  const visiveis = termo
    ? conversas.filter((c) => normalizarBusca(c.nome).includes(termo))
    : conversas;

  return (
    <section
      aria-label="Conversas"
      className={cn(
        'flex min-h-0 flex-col bg-surface lg:w-[340px] lg:shrink-0 lg:border-r lg:border-border',
        className,
      )}
    >
      <div className="flex flex-col gap-3.5 px-4 pt-3.5 pb-2 lg:px-5 lg:pt-[22px] lg:pb-3">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-display text-[26px] font-semibold tracking-[-0.02em] text-text lg:text-[24px]">
            Chat
          </h1>
          <div className="flex items-center gap-2.5">
            <Button variant="soft" size="sm" onClick={() => setNova(true)}>
              + Nova<span className="hidden lg:inline">conversa</span>
            </Button>
            <Link href="/perfil" aria-label={`Perfil de ${user.nome}`} className="lg:hidden">
              <Avatar nome={user.nome} size={32} tone="accent" />
            </Link>
          </div>
        </div>
        <label htmlFor="filtro-conversas" className="sr-only">
          Buscar pessoas ou grupos
        </label>
        <input
          id="filtro-conversas"
          type="search"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          placeholder="Buscar pessoas ou grupos"
          className={inputClasses}
        />
      </div>
      <p className="hidden px-5 py-2 font-mono text-[10.5px] tracking-[0.14em] text-muted lg:block">
        RECENTES
      </p>

      {visiveis.length === 0 ? (
        <p className="px-5 py-6 text-center text-[13px] text-muted">
          {termo
            ? 'Nenhuma conversa com esse nome.'
            : 'Você ainda não tem conversas. Comece uma em "+ Nova".'}
        </p>
      ) : (
        <ul className="min-h-0 flex-1 overflow-y-auto">
          {visiveis.map((c) => {
            const ativa = c.id === ativaId;
            return (
              <li key={c.id}>
                <Link
                  href={`/chat/${c.id}`}
                  aria-current={ativa ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 border-b border-border px-4 py-3 transition-colors hover:bg-bg lg:border-b-0 lg:px-5',
                    ativa && 'lg:bg-bg lg:shadow-[inset_3px_0_0_var(--accent)]',
                  )}
                >
                  <Avatar
                    nome={c.nome}
                    sigla={c.sigla}
                    sizeClassName="size-[46px] text-[17px] lg:size-[42px] lg:text-[15px]"
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-[3px] leading-[normal]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[15px] font-semibold text-text lg:text-[14px]">
                        {c.nome}
                      </span>
                      {c.ultimaMensagem ? (
                        <time
                          dateTime={c.ultimaMensagem.createdAt}
                          className="shrink-0 text-[11px] text-muted"
                        >
                          {formatHoraConversa(c.ultimaMensagem.createdAt)}
                        </time>
                      ) : null}
                    </div>
                    <span className="line-clamp-2 text-[13px] text-muted">
                      {previa(c, user.id)}
                    </span>
                  </div>
                  {c.naoLidas > 0 ? (
                    <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-accent font-mono text-[10.5px] font-semibold text-rail">
                      {c.naoLidas}
                      <span className="sr-only"> não lidas</span>
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <NewConversationDialog
        open={nova}
        onClose={() => setNova(false)}
        user={user}
        conversas={conversas}
        pessoas={pessoas}
        setores={setores}
        podeCriarGrupo={podeCriarGrupo}
      />
    </section>
  );
}
