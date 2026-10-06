import { can } from '@intranet/shared';
import { MessageSquare } from 'lucide-react';
import { notFound } from 'next/navigation';
import { MobileTabBar } from '@/components/layout/mobile-tab-bar';
import { ConversationList } from '@/features/chat/conversation-list';
import { ConversationView } from '@/features/chat/conversation-view';
import { getPublicConfig } from '@/lib/data';
import { getSession } from '@/lib/session';
import { conversasDeExemplo, USUARIO_EXEMPLO } from '../exemplos';

/**
 * Pré-visualização do chat (só desenvolvimento). /preview/chat: lista; /preview/chat/<id>:
 * conversa aberta; ?vazia=1: lista vazia.
 */
export default async function PreviewChat({
  params,
  searchParams,
}: {
  params: Promise<{ id?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (process.env.NODE_ENV === 'production') notFound();
  const [{ id }, sp, sessao, config] = await Promise.all([
    params,
    searchParams,
    getSession(),
    getPublicConfig(),
  ]);
  const user = sessao ?? USUARIO_EXEMPLO;
  const todas = sp.vazia === '1' ? [] : conversasDeExemplo(user);
  const conversaId = id?.[0];
  const aberta = conversaId ? todas.find((c) => c.resumo.id === conversaId) : undefined;
  if (conversaId && !aberta) notFound();

  const lista = (
    <ConversationList
      user={user}
      conversas={todas.map((c) => c.resumo)}
      ativaId={conversaId}
      pessoas={[]}
      setores={[]}
      podeCriarGrupo={can(user.role, 'chat:group:create')}
      base="/preview/chat"
      className={
        aberta
          ? 'hidden lg:flex'
          : 'flex-1 pb-[calc(64px+env(safe-area-inset-bottom))] lg:flex-none lg:pb-0'
      }
    />
  );

  if (aberta) {
    return (
      <>
        {lista}
        <ConversationView
          key={aberta.resumo.id}
          user={user}
          conversa={aberta.resumo}
          mensagensIniciais={aberta.mensagens}
          membros={aberta.membros}
          retencaoDias={config.chatRetentionDays}
          digitando={aberta.digitando}
          simularChegada={aberta.chegada}
          base="/preview/chat"
        />
      </>
    );
  }

  return (
    <>
      {lista}
      <div className="hidden flex-1 flex-col items-center justify-center gap-2 bg-bg p-8 text-center lg:flex">
        <span className="mb-2 inline-flex size-14 items-center justify-center rounded-full bg-surface text-primary-ink shadow-card">
          <MessageSquare size={24} aria-hidden />
        </span>
        <p className="font-titulo text-[18px] font-bold text-text">
          {todas.length ? 'Escolha uma conversa' : 'Nenhuma conversa ainda'}
        </p>
        <p className="max-w-sm text-[14px] text-muted">
          {todas.length
            ? 'Abra uma conversa na lista ao lado ou comece uma nova.'
            : 'Use “Nova conversa” para falar com alguém de outro setor ou unidade.'}
        </p>
      </div>
      <MobileTabBar
        logado
        chat
        naoLidas={todas.reduce((t, c) => t + (c.resumo.silenciada ? 0 : c.resumo.naoLidas), 0)}
      />
    </>
  );
}
