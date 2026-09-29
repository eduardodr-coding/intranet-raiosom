import type { ReactNode } from 'react';
import { ChatRail } from '@/features/chat/chat-rail';
import { requireSession } from '@/lib/session';

export const metadata = { title: 'Chat' };

/** O chat exige login. Desktop: barra lateral escura + lista + conversa ocupando a tela. */
export default async function ChatLayout({ children }: { children: ReactNode }) {
  const user = await requireSession('/chat');
  return (
    <div className="flex h-dvh overflow-hidden bg-surface">
      <ChatRail user={user} />
      <main id="conteudo" className="flex min-w-0 flex-1">
        {children}
      </main>
    </div>
  );
}
