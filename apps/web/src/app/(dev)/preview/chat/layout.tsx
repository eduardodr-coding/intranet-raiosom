import { FlaskConical } from 'lucide-react';
import type { ReactNode } from 'react';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { getExternalLinks } from '@/lib/data';
import { getSession } from '@/lib/session';
import { conversasDeExemplo, USUARIO_EXEMPLO } from './exemplos';

export const metadata = { title: 'Pré-visualização do chat' };

/** Mesma casca de tela cheia do chat real, com conversas de exemplo. */
export default async function PreviewChatLayout({ children }: { children: ReactNode }) {
  const user = (await getSession()) ?? USUARIO_EXEMPLO;
  const naoLidas = conversasDeExemplo(user).reduce(
    (t, c) => t + (c.resumo.silenciada ? 0 : c.resumo.naoLidas),
    0,
  );
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-surface">
      <p
        role="note"
        className="flex shrink-0 items-center justify-center gap-1.5 border-b border-warning bg-warning-soft px-3 py-1 text-[12px] font-medium text-warning-ink"
      >
        <FlaskConical size={13} aria-hidden /> Pré-visualização de desenvolvimento · conversas de
        exemplo, não dados reais
      </p>
      <div className="flex min-h-0 flex-1">
        <AppSidebar
          user={user}
          links={await getExternalLinks()}
          naoLidas={naoLidas}
          chat
          compacta
        />
        <main id="conteudo" className="flex min-w-0 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
