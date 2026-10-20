import type { ReactNode } from 'react';
import { can } from '@intranet/shared';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { CommandPalette } from '@/components/layout/command-palette';
import { InatividadeSessao } from '@/components/layout/inatividade-sessao';
import { MobileTabBar } from '@/components/layout/mobile-tab-bar';
import { SiteFooter } from '@/components/layout/site-footer';
import { SiteHeader } from '@/components/layout/site-header';
import { ChatDock } from '@/features/chat/chat-dock';
import { getConversas, getExternalLinks, getPessoasDoChat, getSetores } from '@/lib/data';
import { chatAtivo } from '@/lib/flags';
import { requireActiveSession } from '@/lib/session';

/**
 * Shell do app. Desktop: barra lateral fixa (navegação, sistemas, conta) + conteúdo.
 * Abaixo de lg: topo enxuto + barra de abas embaixo.
 */
export default async function SiteLayout({ children }: { children: ReactNode }) {
  // O proxy só vê se há cookie; aqui vale a sessão de verdade (e a senha temporária já trocada).
  const user = await requireActiveSession();
  // Com INTRANET_CHAT=0 nem buscamos as conversas: some tudo do chat (barra, abas, Mensagens).
  const chat = chatAtivo() && !!user;
  const [links, conversas, pessoas, setores] = await Promise.all([
    getExternalLinks(),
    chat ? getConversas(user.username) : Promise.resolve([]),
    chat ? getPessoasDoChat() : Promise.resolve([]),
    chat ? getSetores() : Promise.resolve([]),
  ]);
  const naoLidas = conversas.reduce((t, c) => t + (c.silenciada ? 0 : c.naoLidas), 0);

  return (
    <div className="lg:flex">
      <AppSidebar user={user} links={links} naoLidas={naoLidas} chat={chat} />
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <SiteHeader user={user} />
        <main id="conteudo" className="flex-1">
          {children}
        </main>
        <div className="pb-[calc(64px+env(safe-area-inset-bottom))] lg:pb-12">
          <SiteFooter />
        </div>
      </div>
      <MobileTabBar logado={!!user} chat={chat} naoLidas={naoLidas} />
      <InatividadeSessao minutos={Number(process.env.SESSION_IDLE_MINUTES ?? 30)} />
      <CommandPalette links={links} logado={!!user} chat={chat} />
      {chat && user ? (
        <ChatDock
          user={user}
          conversas={conversas}
          pessoas={pessoas}
          setores={setores}
          podeCriarGrupo={can(user.role, 'chat:group:create')}
        />
      ) : null}
    </div>
  );
}
