import type { ReactNode } from 'react';
import { SiteHeader } from '@/components/layout/site-header';
import { getConversas, getExternalLinks } from '@/lib/data';
import { getSession } from '@/lib/session';

/**
 * Telas de edição em tela cheia no mobile (Figma M/Nova publicação: barra própria,
 * sem abas). No desktop mantêm o cabeçalho do site.
 */
export default async function ComposeLayout({ children }: { children: ReactNode }) {
  const user = await getSession();
  const [links, conversas] = await Promise.all([
    getExternalLinks(),
    user ? getConversas(user.username) : Promise.resolve([]),
  ]);
  return (
    <>
      <div className="hidden lg:contents">
        <SiteHeader
          user={user}
          links={links}
          naoLidas={conversas.reduce((t, c) => t + c.naoLidas, 0)}
        />
      </div>
      <main id="conteudo" className="bg-surface lg:bg-bg lg:pb-16">
        {children}
      </main>
    </>
  );
}
