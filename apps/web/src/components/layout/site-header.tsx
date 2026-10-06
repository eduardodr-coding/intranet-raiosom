import type { SessionUser } from '@intranet/shared';
import Link from 'next/link';
import { Avatar } from '../ui/avatar';
import { ButtonLink } from '../ui/button';
import { BuscaGatilho } from './command-palette';
import { Logo } from './logo';
import { ThemeToggleButton } from './theme';

/**
 * Topo do mobile e tablet (abaixo de lg): logo, busca, tema e conta. No desktop a navegação
 * inteira mora na barra lateral.
 */
export function SiteHeader({ user }: { user: SessionUser | null }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/90 backdrop-blur-md lg:hidden">
      <div className="flex h-14 items-center gap-2 px-4">
        <Logo altura={36} />
        <div className="ml-auto flex items-center gap-0.5">
          <BuscaGatilho />
          <ThemeToggleButton />
          {user ? (
            <Link
              href="/perfil"
              aria-label={`Perfil de ${user.nome}`}
              className="ml-1 rounded-full p-0.5"
            >
              <Avatar nome={user.nome} src={user.avatarUrl} size={32} />
            </Link>
          ) : (
            <ButtonLink href="/login" size="sm" className="ml-1.5">
              Entrar
            </ButtonLink>
          )}
        </div>
      </div>
    </header>
  );
}
