'use client';

import {
  type ConversationSummaryDTO,
  formatHoraConversa,
  normalizarBusca,
  type PessoaDTO,
  type SessionUser,
  type SetorDTO,
} from '@intranet/shared';
import { ChevronDown, Maximize2, MessageSquare, Search, SquarePen } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { cn } from '@/lib/cn';
import { type ApiNovaConversa, NewConversationDialog } from './new-conversation-dialog';
import { AvatarGrupo, AvatarPresenca } from './presenca';

/**
 * Lembra se a janela ficou aberta só enquanto o navegador está aberto (sessionStorage) e por
 * usuário. Em PC compartilhado, a janela aberta mostra prévias de conversa: não pode passar de uma
 * pessoa para a próxima (localStorage faria isso).
 */
const chaveAberto = (userId: string) => `rs-chat-dock-aberto:${userId}`;

function lerLembrado(userId: string): boolean {
  try {
    return sessionStorage.getItem(chaveAberto(userId)) === '1';
  } catch {
    return false; // armazenamento bloqueado: começa fechada
  }
}

function previa(c: ConversationSummaryDTO, userId: string): string {
  const u = c.ultimaMensagem;
  if (!u) return 'Nenhuma mensagem ainda';
  if (u.autorId === userId) return `Você: ${u.texto}`;
  return c.tipo === 'GROUP' ? `${u.autorNome.split(' ')[0]}: ${u.texto}` : u.texto;
}

/**
 * Atalho do chat em todas as páginas (desktop): janela "Mensagens" no canto inferior direito,
 * como no LinkedIn. Mostra as conversas recentes, busca e "Nova conversa" sem sair da página.
 * Some dentro do /chat, que já é a tela cheia. No celular o acesso é a aba Chat.
 */
export function ChatDock({
  user,
  conversas,
  pessoas,
  setores,
  podeCriarGrupo,
  hrefConversa = (id) => `/chat/${id}`,
  api,
}: {
  user: SessionUser;
  conversas: ConversationSummaryDTO[];
  pessoas: PessoaDTO[];
  setores: SetorDTO[];
  podeCriarGrupo: boolean;
  /** Endereço de cada conversa (o site em páginas prontas usa /chat/?c=<id>). */
  hrefConversa?: (id: string) => string;
  /** Site em páginas prontas: cria conversas e grupos pela API. */
  api?: ApiNovaConversa;
}) {
  const pathname = usePathname();
  // Lembra se o usuário deixou a janela aberta (conveniência por navegador). No servidor e na
  // hidratação começa fechada; depois vale a escolha salva até o usuário clicar.
  const lembrado = useSyncExternalStore(
    () => () => {},
    () => lerLembrado(user.id),
    () => false,
  );
  const [escolha, setEscolha] = useState<boolean | null>(null);
  const aberto = escolha ?? lembrado;
  const [busca, setBusca] = useState('');
  const [nova, setNova] = useState(false);
  const painelId = useId();
  const raiz = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);

  const alternar = useCallback(
    (v: boolean) => {
      setEscolha(v);
      try {
        sessionStorage.setItem(chaveAberto(user.id), v ? '1' : '0');
      } catch {
        // sem armazenamento: só não lembra
      }
    },
    [user.id],
  );

  useEffect(() => {
    if (!aberto) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && raiz.current?.contains(document.activeElement)) alternar(false);
    };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, [aberto, alternar]);

  if (pathname.startsWith('/chat')) return null;

  const naoLidas = conversas.reduce((t, c) => t + (c.silenciada ? 0 : c.naoLidas), 0);
  const termo = normalizarBusca(busca);
  const lista = conversas
    .filter((c) => !termo || normalizarBusca(`${c.nome} ${c.subtitulo ?? ''}`).includes(termo))
    .sort((a, b) =>
      (b.ultimaMensagem?.createdAt ?? '').localeCompare(a.ultimaMensagem?.createdAt ?? ''),
    )
    .slice(0, 8);

  return (
    <div
      ref={raiz}
      className="fixed right-6 bottom-0 z-40 hidden w-[340px] flex-col overflow-hidden rounded-t-card border border-b-0 border-border bg-surface shadow-raised lg:flex"
    >
      <button
        type="button"
        aria-expanded={aberto}
        aria-controls={painelId}
        aria-label={`Mensagens${naoLidas ? `, ${naoLidas} não lidas` : ''}`}
        onClick={() => {
          alternar(!aberto);
          if (!aberto) setTimeout(() => campo.current?.focus(), 50);
        }}
        className="flex h-12 items-center gap-2.5 px-3 text-left transition-colors hover:bg-bg"
      >
        <span className="relative">
          <Avatar nome={user.nome} src={user.avatarUrl} size={30} />
          {naoLidas > 0 ? (
            <span
              aria-hidden
              className="absolute -top-1 -right-1.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10.5px] leading-[18px] font-bold text-on-primary tabular-nums ring-2 ring-surface"
            >
              {naoLidas > 99 ? '99+' : naoLidas}
            </span>
          ) : null}
        </span>
        <span className="flex-1 font-titulo text-[14.5px] font-bold text-text">Mensagens</span>
        <ChevronDown
          size={18}
          aria-hidden
          className={cn('text-muted transition-transform duration-200', !aberto && 'rotate-180')}
        />
      </button>

      {aberto ? (
        <div
          id={painelId}
          className="flex h-[min(460px,calc(100dvh-140px))] animate-entrar flex-col border-t border-border"
        >
          <div className="flex items-center gap-1.5 p-2">
            <label className="relative flex-1">
              <span className="sr-only">Buscar conversa</span>
              <Search
                size={15}
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-muted"
              />
              <input
                ref={campo}
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar pessoas ou grupos"
                className="h-9 w-full rounded-control border border-border bg-bg pr-2 pl-8 text-[13px] text-text placeholder:text-muted focus:border-primary focus:outline-none"
              />
            </label>
            <button
              type="button"
              onClick={() => setNova(true)}
              aria-label="Nova conversa"
              title="Nova conversa"
              className="inline-flex size-9 items-center justify-center rounded-control text-muted transition-colors hover:bg-bg hover:text-text"
            >
              <SquarePen size={17} aria-hidden />
            </button>
            <Link
              href="/chat"
              aria-label="Abrir o chat em tela cheia"
              title="Abrir o chat em tela cheia"
              className="inline-flex size-9 items-center justify-center rounded-control text-muted transition-colors hover:bg-bg hover:text-text"
            >
              <Maximize2 size={16} aria-hidden />
            </Link>
          </div>

          {lista.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
              <span className="inline-flex size-11 items-center justify-center rounded-full bg-primary-soft text-primary-ink">
                <MessageSquare size={20} aria-hidden />
              </span>
              <p className="text-[13.5px] font-semibold text-text">
                {termo ? 'Nenhuma conversa encontrada' : 'Nenhuma conversa ainda'}
              </p>
              {!termo ? (
                <button
                  type="button"
                  onClick={() => setNova(true)}
                  className="text-[13px] font-semibold text-primary-ink hover:underline"
                >
                  Começar uma conversa
                </button>
              ) : null}
            </div>
          ) : (
            <ul className="scrollbar-none flex-1 overflow-y-auto pb-2">
              {lista.map((c) => {
                const naoLida = !c.silenciada && c.naoLidas > 0;
                return (
                  <li key={c.id}>
                    <Link
                      href={hrefConversa(c.id)}
                      aria-label={`${c.nome}${naoLida ? `, ${c.naoLidas} não lidas` : ''}`}
                      className="mx-1.5 flex items-center gap-2.5 rounded-control px-2 py-2 transition-colors hover:bg-bg"
                    >
                      {c.tipo === 'GROUP' ? (
                        <AvatarGrupo
                          nome={c.nome}
                          sigla={c.sigla}
                          size={36}
                          membros={c.membrosPreview}
                        />
                      ) : (
                        <AvatarPresenca
                          nome={c.nome}
                          sigla={c.sigla}
                          src={c.avatarUrl}
                          size={36}
                          presenca={c.presenca}
                        />
                      )}
                      <span aria-hidden className="flex min-w-0 flex-1 flex-col leading-tight">
                        <span className="flex items-baseline justify-between gap-2">
                          <span
                            className={cn(
                              'truncate text-[13.5px] text-text',
                              naoLida ? 'font-bold' : 'font-medium',
                            )}
                          >
                            {c.nome}
                          </span>
                          {c.ultimaMensagem ? (
                            <time
                              dateTime={c.ultimaMensagem.createdAt}
                              className="shrink-0 text-[11px] text-muted tabular-nums"
                            >
                              {formatHoraConversa(c.ultimaMensagem.createdAt)}
                            </time>
                          ) : null}
                        </span>
                        <span className="mt-0.5 flex items-center gap-2">
                          <span
                            className={cn(
                              'min-w-0 flex-1 truncate text-[12.5px]',
                              naoLida ? 'font-semibold text-text' : 'text-muted',
                            )}
                          >
                            {previa(c, user.id)}
                          </span>
                          {naoLida ? (
                            <span className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10.5px] leading-[18px] font-bold text-on-primary tabular-nums">
                              {c.naoLidas}
                            </span>
                          ) : null}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}

      <NewConversationDialog
        open={nova}
        onClose={() => setNova(false)}
        user={user}
        conversas={conversas}
        pessoas={pessoas}
        setores={setores}
        podeCriarGrupo={podeCriarGrupo}
        api={api}
      />
    </div>
  );
}
