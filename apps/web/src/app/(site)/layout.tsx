import type { ReactNode } from 'react';
import { can } from '@intranet/shared';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { CommandPalette } from '@/components/layout/command-palette';
import { MobileTabBar } from '@/components/layout/mobile-tab-bar';
import { SiteFooter } from '@/components/layout/site-footer';
import { SiteHeader } from '@/components/layout/site-header';
import { ChatDock } from '@/features/chat/chat-dock';
import { getConversas, getExternalLinks, getPessoasDoChat, getSetores } from '@/lib/data';
import { getSession } from '@/lib/session';

/**
 * Shell do app. Desktop: barra lateral fixa (navegação, sistemas, conta) + conteúdo.
 * Abaixo de lg: topo enxuto + barra de abas embaixo.
 */
export default async function SiteLayout({ children }: { children: ReactNode }) {
  const user = await getSession();
  const [links, conversas, pessoas, setores] = await Promise.all([
    getExternalLinks(),
    user ? getConversas(user.username) : Promise.resolve([]),
    user ? getPessoasDoChat() : Promise.resolve([]),
    user ? getSetores() : Promise.resolve([]),
  ]);
  const naoLidas = conversas.reduce((t, c) => t + (c.silenciada ? 0 : c.naoLidas), 0);

  return (
    <div className="lg:flex">
      <AppSidebar user={user} links={links} naoLidas={naoLidas} />
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <SiteHeader user={user} />
        <main id="conteudo" className="flex-1">
          {children}
        </main>
        <div className="pb-[calc(64px+env(safe-area-inset-bottom))] lg:pb-12">
          <SiteFooter />
        </div>
      </div>
      <MobileTabBar logado={!!user} naoLidas={naoLidas} />
      <CommandPalette links={links} logado={!!user} />
      {user ? (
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
