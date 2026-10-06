import { can } from '@intranet/shared';
import { notFound } from 'next/navigation';
import { ConversationList } from '@/features/chat/conversation-list';
import { ConversationView } from '@/features/chat/conversation-view';
import {
  getConversa,
  getConversas,
  getPessoasDoChat,
  getPublicConfig,
  getSetores,
} from '@/lib/data';
import { chatAtivo } from '@/lib/flags';
import { requireSession } from '@/lib/session';

export default async function Conversa({ params }: { params: Promise<{ id: string }> }) {
  if (!chatAtivo()) notFound();
  const { id } = await params;
  const user = await requireSession(`/chat/${id}`);
  const [conversas, dados, pessoas, setores, config] = await Promise.all([
    getConversas(user.username),
    getConversa(user.username, id),
    getPessoasDoChat(),
    getSetores(),
    getPublicConfig(),
  ]);
  // Quem não é membro recebe 404, não 403: não revelamos que a conversa existe.
  if (!dados) notFound();

  return (
    <>
      <ConversationList
        user={user}
        conversas={conversas}
        ativaId={id}
        pessoas={pessoas}
        setores={setores}
        podeCriarGrupo={can(user.role, 'chat:group:create')}
        className="hidden lg:flex"
      />
      <ConversationView
        key={id}
        user={user}
        conversa={dados.resumo}
        mensagensIniciais={dados.mensagens}
        membros={dados.membros}
        retencaoDias={config.chatRetentionDays}
      />
    </>
  );
}
