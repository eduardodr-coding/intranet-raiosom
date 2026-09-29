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

/**
 * Cabeçalho único em faixa escura (desktop e mobile). Webmail e PACS ficam à direita
 * como atalhos de sistema; o resto da navegação no centro.
 */
export function SiteHeader({
  user,
  links,
  naoLidas,
}: {
  user: SessionUser | null;
  links: ExternalLinkDTO[];
  naoLidas: number;
}) {
  const noMenu = links.filter((l) => l.noMenu && l.url);
  return (
    <header className="sticky top-0 z-40 border-b border-on-primary/10 bg-rail text-on-primary">
      <div className="mx-auto flex h-14 w-full max-w-[1248px] items-center gap-4 px-4 lg:h-16 lg:gap-6 lg:px-6">
        <Logo sobreEscuro compacto className="lg:hidden" />
        <Logo sobreEscuro animada className="hidden lg:inline-flex" />

        <MainMenu className="hidden lg:block" />

        <div className="ml-auto flex items-center gap-1.5 lg:gap-2">
          {noMenu.length > 0 ? (
            <ul className="mr-2 hidden items-center gap-4 2xl:flex">
              {noMenu.map((l) => (
                <li key={l.chave}>
                  <a
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group font-mono text-[11.5px] tracking-[0.08em] whitespace-nowrap text-on-primary/60 uppercase transition-colors hover:text-accent"
                  >
                    {l.titulo}
                    <span
                      aria-hidden
                      className="ml-0.5 inline-block transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    >
                      ↗
                    </span>
                    <span className="sr-only"> (abre em nova aba)</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}

          <CommandPalette links={links} logado={!!user} />
          <ThemeCycleButton className="hidden sm:inline-flex" />

          {user ? (
            <>
              <Link
                href="/chat"
                aria-label={`Chat${naoLidas ? `, ${naoLidas} mensagens não lidas` : ''}`}
                className="relative hidden size-9 items-center justify-center rounded-control text-on-primary/70 transition-colors hover:bg-on-primary/10 hover:text-on-primary lg:inline-flex"
              >
                <MessageSquare size={18} aria-hidden />
                {naoLidas > 0 ? (
                  <span
                    aria-hidden
                    className="absolute -top-0.5 -right-0.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] leading-[18px] font-semibold text-rail"
                  >
                    {naoLidas}
                  </span>
                ) : null}
              </Link>
              <div className="hidden lg:block">
                <UserMenu user={user} />
              </div>
              <Link href="/perfil" aria-label={`Perfil de ${user.nome}`} className="lg:hidden">
                <Avatar nome={user.nome} size={30} tone="accent" />
              </Link>
            </>
          ) : (
            <ButtonLink href="/login" variant="accent" size="sm" className="lg:h-9 lg:px-4">
              Entrar
            </ButtonLink>
          )}
        </div>
      </div>
    </header>
  );
}
