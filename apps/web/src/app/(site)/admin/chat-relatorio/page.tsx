import { MessageSquareText } from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';
import { requirePermission } from '@/lib/session';

export const metadata = { title: 'Relatório do chat' };

export default async function AdminChatRelatorio() {
  await requirePermission('chat:report', '/admin/chat-relatorio');
  return (
    <EmptyState
      icone={<MessageSquareText size={22} aria-hidden />}
      titulo="Disponível no sistema publicado"
      descricao="O relatório de uso do chat lê as conversas reais e por isso só funciona no site publicado, não na demonstração."
    />
  );
}
