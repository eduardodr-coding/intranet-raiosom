'use client';

import { can, type ExternalLinkDTO, type SessionUser } from '@intranet/shared';
import { type ReactNode, useEffect } from 'react';
import { ChatDock } from '@/features/chat/chat-dock';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { CommandPalette } from '@/components/layout/command-palette';
import { InatividadeSessao } from '@/components/layout/inatividade-sessao';
import { MobileTabBar } from '@/components/layout/mobile-tab-bar';
import { SiteFooter } from '@/components/layout/site-footer';
import { SiteHeader } from '@/components/layout/site-header';
import { buscarDados, irPara } from '@/lib/cliente/api';
import { abrirConversaDireta, ChatProvider, criarGrupo, useChat } from '@/lib/cliente/chat';
import { getExternalLinks, getSetores } from '@/lib/cliente/dados';
import { apiDoMural, MuralApiContext } from '@/lib/cliente/mural';
import { SessaoProvider } from '@/lib/cliente/sessao';
import { useDados } from '@/lib/cliente/usar-dados';
import { Carregando } from './base';

const MINUTOS = Number(process.env.NEXT_PUBLIC_SESSAO_OCIOSA_MIN ?? 30);
/** O chat vem ligado; INTRANET_CHAT=0 ao empacotar o desliga. */
export const CHAT_LIGADO = process.env.NEXT_PUBLIC_INTRANET_CHAT !== '0';
/** O mural vem ligado; INTRANET_MURAL=0 ao empacotar o desliga. */
export const MURAL_LIGADO = process.env.NEXT_PUBLIC_INTRANET_MURAL !== '0';

/** Sessão e atalhos dos sistemas, buscados na API. Sem sessão a API leva ao login. */
function useSessaoELinks(): { user: SessionUser; links: ExternalLinkDTO[] } | null {
  const { dados } = useDados(
    () =>
      Promise.all([buscarDados<{ user: SessionUser }>('sessao'), getExternalLinks()]).then(
        ([s, links]) => ({ user: s.user, links }),
      ),
    [],
  );
  const trocar = !!dados?.user.mustChangePassword;
  useEffect(() => {
    if (trocar) irPara('/trocar-senha');
  }, [trocar]);
  return dados && !trocar ? dados : null;
}

/** Peças que mostram o número de não lidas do chat (precisam estar dentro do ChatProvider). */
function Barras({
  user,
  links,
  compacta = false,
  children,
}: {
  user: SessionUser;
  links: ExternalLinkDTO[];
  compacta?: boolean;
  children: ReactNode;
}) {
  const { naoLidas } = useChat();
  const n = CHAT_LIGADO ? naoLidas : 0;
  return (
    <>
      <AppSidebar user={user} links={links} naoLidas={n} chat={CHAT_LIGADO} compacta={compacta} />
      {children}
      <InatividadeSessao minutos={MINUTOS} />
      <CommandPalette links={links} logado chat={CHAT_LIGADO} />
    </>
  );
}

/** Janela "Mensagens" no canto da tela (desktop), igual à do LinkedIn, em todas as páginas. */
function DockDoSite({ user }: { user: SessionUser }) {
  const { conversas, pessoas } = useChat();
  const { dados: setores } = useDados(() => getSetores(), []);
  if (!CHAT_LIGADO || !conversas) return null;
  return (
    <ChatDock
      user={user}
      conversas={conversas}
      pessoas={[]}
      setores={setores ?? []}
      podeCriarGrupo={can(user.role, 'chat:group:create')}
      hrefConversa={(id) => `/chat/?c=${id}`}
      api={{ pessoas, abrirDireta: abrirConversaDireta, criarGrupo }}
    />
  );
}

function BarraInferior() {
  const { naoLidas } = useChat();
  return <MobileTabBar logado chat={CHAT_LIGADO} naoLidas={CHAT_LIGADO ? naoLidas : 0} />;
}

/**
 * O mesmo shell do app (barra lateral, topo, abas embaixo) do layout do servidor, para o site em
 * páginas prontas: a sessão vem da API. Sem sessão a API leva ao login; com a senha temporária,
 * à troca de senha.
 */
export function ShellDoSite({ children }: { children: ReactNode }) {
  const dados = useSessaoELinks();
  if (!dados) {
    return (
      <div className="min-h-dvh">
        <Carregando />
      </div>
    );
  }
  return (
    <SessaoProvider user={dados.user}>
      <MuralApiContext.Provider value={apiDoMural}>
        <ChatProvider>
          <div className="lg:flex">
            <Barras user={dados.user} links={dados.links}>
              <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
                <SiteHeader user={dados.user} />
                <main id="conteudo" className="flex-1">
                  {children}
                </main>
                <div className="pb-[calc(64px+env(safe-area-inset-bottom))] lg:pb-12">
                  <SiteFooter />
                </div>
              </div>
              <BarraInferior />
              <DockDoSite user={dados.user} />
            </Barras>
          </div>
        </ChatProvider>
      </MuralApiContext.Provider>
    </SessaoProvider>
  );
}

/** Shell do chat: barra lateral compacta e a lista + conversa ocupando a tela. */
export function ShellDoChat({ children }: { children: ReactNode }) {
  const dados = useSessaoELinks();
  if (!dados) {
    return (
      <div className="min-h-dvh">
        <Carregando />
      </div>
    );
  }
  return (
    <SessaoProvider user={dados.user}>
      <ChatProvider>
        <div className="flex h-dvh overflow-hidden bg-surface">
          <Barras user={dados.user} links={dados.links} compacta>
            <main id="conteudo" className="flex min-w-0 flex-1">
              {children}
            </main>
          </Barras>
        </div>
      </ChatProvider>
    </SessaoProvider>
  );
}

/**
 * Telas de edição (criar publicação): no desktop mantêm a barra lateral do app; no celular, tela
 * cheia (o formulário traz a própria barra).
 */
export function ShellDoCompose({ children }: { children: ReactNode }) {
  const dados = useSessaoELinks();
  if (!dados) {
    return (
      <div className="min-h-dvh">
        <Carregando />
      </div>
    );
  }
  return (
    <SessaoProvider user={dados.user}>
      <MuralApiContext.Provider value={apiDoMural}>
        <ChatProvider>
          <div className="lg:flex">
            <Barras user={dados.user} links={dados.links}>
              <main id="conteudo" className="min-w-0 flex-1 bg-surface lg:bg-bg lg:pb-16">
                {children}
              </main>
            </Barras>
          </div>
        </ChatProvider>
      </MuralApiContext.Provider>
    </SessaoProvider>
  );
}
