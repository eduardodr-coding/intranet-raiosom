import type { ReactNode } from 'react';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { CommandPalette } from '@/components/layout/command-palette';
import { getConversas, getExternalLinks } from '@/lib/data';
import { chatAtivo } from '@/lib/flags';
import { requireSession } from '@/lib/session';
import { notFound } from 'next/navigation';

export const metadata = { title: 'Chat' };

/**
 * O chat exige login. Desktop: a mesma barra lateral do app, compacta, + lista + conversa
 * ocupando a tela.
 */
export default async function ChatLayout({ children }: { children: ReactNode }) {
  // INTRANET_CHAT=0: /chat e /chat/[id] não existem (a versão 1 sai sem o chat).
  if (!chatAtivo()) notFound();
  const user = await requireSession('/chat');
  const [conversas, links] = await Promise.all([getConversas(user.username), getExternalLinks()]);
  const naoLidas = conversas.reduce((t, c) => t + (c.silenciada ? 0 : c.naoLidas), 0);
  return (
    <div className="flex h-dvh overflow-hidden bg-surface">
      <AppSidebar user={user} links={links} naoLidas={naoLidas} chat compacta />
      <main id="conteudo" className="flex min-w-0 flex-1">
        {children}
      </main>
      <CommandPalette links={links} logado chat />
    </div>
  );
}
