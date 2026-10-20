import type { ReactNode } from 'react';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { CommandPalette } from '@/components/layout/command-palette';
import { InatividadeSessao } from '@/components/layout/inatividade-sessao';
import { getConversas, getExternalLinks } from '@/lib/data';
import { chatAtivo } from '@/lib/flags';
import { requireActiveSession } from '@/lib/session';

/**
 * Telas de edição: tela cheia no mobile (barra própria, sem abas). No desktop mantêm a barra
 * lateral do app.
 */
export default async function ComposeLayout({ children }: { children: ReactNode }) {
  const user = await requireActiveSession();
  const chat = chatAtivo();
  const [links, conversas] = await Promise.all([
    getExternalLinks(),
    user && chat ? getConversas(user.username) : Promise.resolve([]),
  ]);
  return (
    <div className="lg:flex">
      <AppSidebar
        user={user}
        links={links}
        chat={chat}
        naoLidas={conversas.reduce((t, c) => t + (c.silenciada ? 0 : c.naoLidas), 0)}
      />
      <main id="conteudo" className="min-w-0 flex-1 bg-surface lg:bg-bg lg:pb-16">
        {children}
      </main>
      <InatividadeSessao minutos={Number(process.env.SESSION_IDLE_MINUTES ?? 30)} />
      <CommandPalette links={links} logado={!!user} chat={chat} />
    </div>
  );
}
