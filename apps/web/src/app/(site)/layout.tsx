import type { ReactNode } from 'react';
import { MobileTabBar } from '@/components/layout/mobile-tab-bar';
import { SiteHeader } from '@/components/layout/site-header';
import { getConversas, getExternalLinks } from '@/lib/data';
import { getSession } from '@/lib/session';

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const user = await getSession();
  const [links, conversas] = await Promise.all([
    getExternalLinks(),
    user ? getConversas(user.username) : Promise.resolve([]),
  ]);
  const naoLidas = conversas.reduce((t, c) => t + c.naoLidas, 0);

  return (
    <>
      <SiteHeader user={user} links={links} naoLidas={naoLidas} />
      <main id="conteudo" className="pb-[calc(76px+env(safe-area-inset-bottom))] lg:pb-16">
        {children}
      </main>
      <MobileTabBar logado={!!user} naoLidas={naoLidas} />
    </>
  );
}
