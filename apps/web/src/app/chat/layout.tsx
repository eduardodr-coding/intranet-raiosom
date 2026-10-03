import type { ReactNode } from 'react';
import { ChatRail } from '@/features/chat/chat-rail';
import { getConversas } from '@/lib/data';
import { requireSession } from '@/lib/session';

export const metadata = { title: 'Chat' };

/** O chat exige login. Desktop: barra de apps + lista + conversa ocupando a tela (padrão Teams). */
export default async function ChatLayout({ children }: { children: ReactNode }) {
  const user = await requireSession('/chat');
  const conversas = await getConversas(user.username);
  const naoLidas = conversas.reduce((t, c) => t + (c.silenciada ? 0 : c.naoLidas), 0);
  return (
    <div className="flex h-dvh overflow-hidden bg-surface">
      <ChatRail user={user} naoLidas={naoLidas} />
      <main id="conteudo" className="flex min-w-0 flex-1">
        {children}
      </main>
    </div>
  );
}
