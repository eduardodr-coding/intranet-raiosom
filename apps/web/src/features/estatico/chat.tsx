'use client';

import { can } from '@intranet/shared';
import { MessageSquare, WifiOff } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import { MobileTabBar } from '@/components/layout/mobile-tab-bar';
import { ButtonLink } from '@/components/ui/button';
import { ConversationList } from '@/features/chat/conversation-list';
import { type ApiConversa, ConversationView } from '@/features/chat/conversation-view';
import type { GestaoGrupo } from '@/features/chat/painel-grupo';
import { RECURSOS_REAIS, RecursosContext } from '@/features/chat/recursos';
import {
  abrirConversaDireta,
  acoesDoGrupo,
  apagarMensagem,
  criarGrupo,
  editarMensagem,
  enviarMensagem,
  marcarComoLida,
  useChat,
} from '@/lib/cliente/chat';
import { getSetores } from '@/lib/cliente/dados';
import { useSessao } from '@/lib/cliente/sessao';
import { LIMITS } from '@intranet/shared';
import { ComDados } from './base';
import { CHAT_LIGADO } from './shell';

const hrefConversa = (id: string) => `/chat/?c=${id}`;

/**
 * Página do chat (a mesma tela do protótipo, ligada ao servidor): lista de conversas à esquerda e
 * a conversa aberta ao lado. No celular aparece uma coisa de cada vez. A conversa aberta vem na
 * própria endereço (/chat/?c=<id>), porque o site em páginas prontas não tem rotas dinâmicas.
 */
export function ChatPagina() {
  const user = useSessao();
  const sp = useSearchParams();
  const router = useRouter();
  const id = sp.get('c');
  const chat = useChat();

  useEffect(() => {
    chat.abrirConversa(id);
    return () => chat.abrirConversa(null);
    // abrirConversa é estável
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const api = useMemo<ApiConversa | undefined>(
    () =>
      id
        ? {
            enviar: (texto, arquivos, clientId, respostaA) =>
              enviarMensagem(id, clientId, texto, arquivos, respostaA),
            editar: editarMensagem,
            apagar: apagarMensagem,
            lido: () => {
              void marcarComoLida(id).then(() => chat.atualizarAgora());
            },
            atualizar: chat.atualizarAgora,
          }
        : undefined,
    // atualizarAgora é estável
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id],
  );

  // Gestão do grupo (nome, foto, participantes, administradores): o servidor confere, a cada
  // chamada, se quem pediu é administrador daquele grupo.
  const gestao = useMemo<GestaoGrupo | undefined>(
    () => {
      if (!id) return undefined;
      const acoes = acoesDoGrupo(id, chat.atualizarAgora);
      return {
        ...acoes,
        // Depois de excluir, a conversa deixou de existir: volta para a lista.
        excluir: async () => {
          await acoes.excluir();
          router.replace('/chat/');
        },
        pessoas: chat.pessoas,
      };
    },
    // atualizarAgora e pessoas são estáveis
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id],
  );

  // Rede de segurança: a conversa aberta, com a aba à vista, não pode continuar "não lida". Se o aviso
  // de leitura falhou (rede, servidor ocupado) ou chegou antes da mensagem, repete a cada 4 s.
  const naoLidasAqui = id ? (chat.conversas?.find((c) => c.id === id)?.naoLidas ?? 0) : 0;
  useEffect(() => {
    if (!id || naoLidasAqui <= 0) return;
    const t = window.setInterval(() => {
      if (document.visibilityState === 'visible') api?.lido();
    }, 4000);
    return () => window.clearInterval(t);
  }, [id, naoLidasAqui > 0, api]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!CHAT_LIGADO) {
    return <p className="m-auto p-8 text-center text-[14px] text-muted">O chat não está ativo.</p>;
  }

  const conversas = chat.conversas;
  const resumo = id && conversas ? conversas.find((c) => c.id === id) : undefined;
  const naoLidasTotal = chat.naoLidas;

  return (
    <RecursosContext.Provider value={RECURSOS_REAIS}>
      <ComDados carregar={() => getSetores()}>
        {(setores) => (
          <>
            <ConversationList
              user={user}
              conversas={conversas ?? []}
              {...(id ? { ativaId: id } : {})}
              pessoas={[]}
              setores={setores}
              podeCriarGrupo={can(user.role, 'chat:group:create')}
              hrefConversa={hrefConversa}
              api={{ pessoas: chat.pessoas, abrirDireta: abrirConversaDireta, criarGrupo }}
              className={
                id
                  ? 'hidden lg:flex'
                  : 'flex-1 pb-[calc(64px+env(safe-area-inset-bottom))] lg:flex-none lg:pb-0'
              }
            />

            {!id ? (
              <div className="hidden flex-1 flex-col items-center justify-center gap-2 bg-bg p-8 text-center lg:flex">
                <span className="mb-2 inline-flex size-14 items-center justify-center rounded-full bg-surface text-primary-ink shadow-card">
                  <MessageSquare size={24} aria-hidden />
                </span>
                <p className="font-titulo text-[18px] font-bold text-text">
                  {conversas === null
                    ? 'Carregando…'
                    : conversas.length
                      ? 'Escolha uma conversa'
                      : 'Nenhuma conversa ainda'}
                </p>
                <p className="max-w-sm text-[14px] text-muted">
                  {conversas?.length
                    ? 'Abra uma conversa na lista ao lado ou comece uma nova.'
                    : 'Use “Nova conversa” para falar com alguém de outro setor ou unidade.'}
                </p>
              </div>
            ) : chat.naoEncontrada ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 bg-bg p-8 text-center">
                <p className="font-titulo text-[18px] font-bold text-text">
                  Conversa não encontrada
                </p>
                <p className="max-w-sm text-[14px] text-muted">
                  Ela pode ter sido apagada ou você não participa dela.
                </p>
                <ButtonLink href="/chat/">Voltar para o chat</ButtonLink>
              </div>
            ) : resumo && chat.aberta && chat.aberta.id === id ? (
              <ConversationView
                key={id}
                user={user}
                conversa={resumo}
                mensagensIniciais={chat.aberta.mensagens}
                remotas={chat.aberta.mensagens}
                lidoAte={chat.aberta.lidoAte}
                membros={chat.aberta.membros}
                retencaoDias={LIMITS.CHAT_RETENTION_DAYS}
                base="/chat/"
                {...(api ? { api } : {})}
                {...(gestao && resumo.tipo === 'GROUP' ? { gestao } : {})}
                historico={{ temMais: chat.aberta.temMais, carregar: chat.carregarMais }}
              />
            ) : (
              <div className="flex flex-1 items-center justify-center bg-bg text-[14px] text-muted">
                Abrindo a conversa…
              </div>
            )}

            {chat.semConexao ? (
              <p
                role="status"
                className="fixed top-3 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-control bg-text px-3 py-1.5 text-[12.5px] font-medium text-bg shadow-raised"
              >
                <WifiOff size={14} aria-hidden /> Sem conexão. Tentando de novo…
              </p>
            ) : null}

            {!id ? <MobileTabBar logado chat naoLidas={naoLidasTotal} /> : null}
            <Link href="/" className="sr-only">
              Voltar para o início
            </Link>
          </>
        )}
      </ComDados>
    </RecursosContext.Provider>
  );
}
