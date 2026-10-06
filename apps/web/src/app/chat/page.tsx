import { can } from '@intranet/shared';
import { MessageSquare } from 'lucide-react';
import { MobileTabBar } from '@/components/layout/mobile-tab-bar';
import { ConversationList } from '@/features/chat/conversation-list';
import { getConversas, getPessoasDoChat, getSetores } from '@/lib/data';
import { notFound } from 'next/navigation';
import { chatAtivo } from '@/lib/flags';
import { requireSession } from '@/lib/session';

export default async function Chat() {
  if (!chatAtivo()) notFound();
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
        className="flex-1 pb-[calc(64px+env(safe-area-inset-bottom))] lg:flex-none lg:pb-0"
      />
      <div className="hidden flex-1 flex-col items-center justify-center gap-2 bg-bg p-8 text-center lg:flex">
        <span className="mb-2 inline-flex size-14 items-center justify-center rounded-full bg-surface text-primary-ink shadow-card">
          <MessageSquare size={24} aria-hidden />
        </span>
        <p className="font-titulo text-[18px] font-bold text-text">
          {conversas.length ? 'Escolha uma conversa' : 'Nenhuma conversa ainda'}
        </p>
        <p className="max-w-sm text-[14px] text-muted">
          {conversas.length
            ? 'Abra uma conversa na lista ao lado ou comece uma nova.'
            : 'Use “Nova conversa” para falar com alguém de outro setor ou unidade.'}
        </p>
      </div>
      <MobileTabBar logado chat naoLidas={naoLidas} />
    </>
  );
}
