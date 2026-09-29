import { can } from '@intranet/shared';
import { Sonar } from '@/components/brand/sonar';
import { MobileTabBar } from '@/components/layout/mobile-tab-bar';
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
        className="flex-1 pb-[calc(70px+env(safe-area-inset-bottom))] lg:flex-none lg:pb-0"
      />
      <div className="relative hidden flex-1 flex-col items-center justify-center overflow-hidden bg-bg p-8 text-center lg:flex">
        <div className="relative mb-6 size-40 text-primary-ink">
          <Sonar className="inset-0 text-primary-ink" aneis={3} />
        </div>
        <p className="font-display text-[22px] font-semibold text-text">
          {conversas.length ? 'Escolha uma conversa' : 'Nenhuma conversa ainda'}
        </p>
        <p className="mt-2 max-w-sm text-[14px] leading-[1.55] text-muted">
          {conversas.length
            ? 'Abra uma conversa na lista ao lado ou comece uma nova.'
            : 'Use “Nova conversa” para falar com alguém de outro setor ou unidade.'}
        </p>
      </div>
      <MobileTabBar logado naoLidas={naoLidas} />
    </>
  );
}
