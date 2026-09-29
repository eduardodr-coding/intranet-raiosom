import type { ExternalLinkDTO, SessionUser } from '@intranet/shared';
import { MessageSquare } from 'lucide-react';
import Link from 'next/link';
import { Avatar } from '../ui/avatar';
import { ButtonLink } from '../ui/button';
import { CommandPalette } from './command-palette';
import { Logo } from './logo';
import { MainMenu } from './main-menu';
import { ThemeCycleButton } from './theme';
import { UserMenu } from './user-menu';

const iconeBotao =
  'relative inline-flex size-9 items-center justify-center rounded-control text-muted transition-colors hover:bg-bg hover:text-text';

/** Cabeçalho fixo: logo, menu, busca e conta. */
export function SiteHeader({
  user,
  links,
  naoLidas,
}: {
  user: SessionUser | null;
  links: ExternalLinkDTO[];
  naoLidas: number;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-[1248px] items-center gap-6 px-4 lg:h-[76px] lg:px-6">
        <Logo altura={42} className="lg:hidden" />
        <Logo altura={54} className="hidden lg:inline-flex" />

        <MainMenu className="hidden lg:block" />

        <div className="ml-auto flex items-center gap-1.5">
          <CommandPalette links={links} logado={!!user} />
          <ThemeCycleButton className="hidden sm:inline-flex" />

          {user ? (
            <>
              <Link
                href="/chat"
                aria-label={`Chat${naoLidas ? `, ${naoLidas} mensagens não lidas` : ''}`}
                className={`${iconeBotao} hidden lg:inline-flex`}
              >
                <MessageSquare size={18} aria-hidden />
                {naoLidas > 0 ? (
                  <span
                    aria-hidden
                    className="absolute top-0.5 right-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-4 font-semibold text-on-primary"
                  >
                    {naoLidas}
                  </span>
                ) : null}
              </Link>
              <div className="hidden lg:block">
                <UserMenu user={user} />
              </div>
              <Link href="/perfil" aria-label={`Perfil de ${user.nome}`} className="lg:hidden">
                <Avatar nome={user.nome} size={30} />
              </Link>
            </>
          ) : (
            <ButtonLink href="/login" size="sm" className="ml-1">
              Entrar
            </ButtonLink>
          )}
        </div>
      </div>
    </header>
  );
}
