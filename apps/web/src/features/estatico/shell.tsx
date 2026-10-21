'use client';

import type { SessionUser } from '@intranet/shared';
import { type ReactNode, useEffect } from 'react';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { CommandPalette } from '@/components/layout/command-palette';
import { InatividadeSessao } from '@/components/layout/inatividade-sessao';
import { MobileTabBar } from '@/components/layout/mobile-tab-bar';
import { SiteFooter } from '@/components/layout/site-footer';
import { SiteHeader } from '@/components/layout/site-header';
import { buscarDados, irPara } from '@/lib/cliente/api';
import { getExternalLinks } from '@/lib/cliente/dados';
import { SessaoProvider } from '@/lib/cliente/sessao';
import { useDados } from '@/lib/cliente/usar-dados';
import { Carregando } from './base';

const MINUTOS = Number(process.env.NEXT_PUBLIC_SESSAO_OCIOSA_MIN ?? 30);

/**
 * O mesmo shell do app (barra lateral, topo, abas embaixo) do layout do servidor, para o site em
 * páginas prontas: a sessão vem da API. Sem sessão a API leva ao login; com a senha temporária,
 * à troca de senha. O chat ainda não existe nesta versão.
 */
export function ShellDoSite({ children }: { children: ReactNode }) {
  const { dados } = useDados(
    () =>
      Promise.all([buscarDados<{ user: SessionUser }>('sessao'), getExternalLinks()]).then(
        ([s, links]) => ({ user: s.user, links }),
      ),
    [],
  );
  const user = dados?.user;
  const trocar = !!user?.mustChangePassword;
  useEffect(() => {
    if (trocar) irPara('/trocar-senha');
  }, [trocar]);

  if (!dados || trocar) {
    return (
      <div className="min-h-dvh">
        <Carregando />
      </div>
    );
  }

  return (
    <SessaoProvider user={dados.user}>
      <div className="lg:flex">
        <AppSidebar user={dados.user} links={dados.links} naoLidas={0} chat={false} />
        <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
          <SiteHeader user={dados.user} />
          <main id="conteudo" className="flex-1">
            {children}
          </main>
          <div className="pb-[calc(64px+env(safe-area-inset-bottom))] lg:pb-12">
            <SiteFooter />
          </div>
        </div>
        <MobileTabBar logado chat={false} naoLidas={0} />
        <InatividadeSessao minutos={MINUTOS} />
        <CommandPalette links={dados.links} logado chat={false} />
      </div>
    </SessaoProvider>
  );
}
