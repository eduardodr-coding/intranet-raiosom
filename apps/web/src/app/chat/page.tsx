import { can } from '@intranet/shared';
import { MessagesSquare } from 'lucide-react';
import { MobileTabBar } from '@/components/layout/mobile-tab-bar';
import { EmptyState } from '@/components/ui/empty-state';
import { ConversationList } from '@/features/chat/conversation-list';
import { getConversas, getPessoasDoChat, getSetores } from '@/lib/data';
import { requireSession } from '@/lib/session';

export default async function Chat() {
  const user = await requireSession('/chat');
  const [conversas, pessoas, setores] = await Promise.all([
    getConversas(user.username),
    getPessoasDoChat(),
    getSetores(),
  ]);
  const naoLidas = conversas.reduce((t, c) => t + c.naoLidas, 0);

  return (
    <>
      <ConversationList
        user={user}
        conversas={conversas}
        pessoas={pessoas}
        setores={setores}
        podeCriarGrupo={can(user.role, 'chat:group:create')}
        className="flex-1 pb-[calc(76px+env(safe-area-inset-bottom))] lg:flex-none lg:pb-0"
      />
      <div className="hidden flex-1 items-center justify-center bg-bg p-8 lg:flex">
        <EmptyState
          icone={<MessagesSquare size={22} aria-hidden />}
          titulo="Selecione uma conversa"
          descricao="Escolha uma conversa na lista ou comece uma nova."
          className="max-w-md"
        />
      </div>
      <MobileTabBar logado naoLidas={naoLidas} />
    </>
  );
}
