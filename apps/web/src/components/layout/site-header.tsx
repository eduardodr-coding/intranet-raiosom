import type { ExternalLinkDTO, SessionUser } from '@intranet/shared';
import { Search } from 'lucide-react';
import Link from 'next/link';
import { logout } from '@/lib/actions/auth';
import { Avatar } from '../ui/avatar';
import { ButtonLink } from '../ui/button';
import { SearchForm } from '../ui/field';
import { Logo } from './logo';
import { MainMenu } from './main-menu';
import { ThemeCycleButton } from './theme';
import { UserMenu } from './user-menu';

/**
 * Cabeçalho fixo. Desktop (>= 1024px): barra branca + menu azul (Figma D/*).
 * Mobile: barra compacta com PACS e Entrar/avatar (Figma M/*).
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
  const pacs = links.find((l) => l.chave === 'pacs' && l.url);
  return (
    <header className="sticky top-0 z-40">
      {/* Desktop */}
      <div className="hidden bg-surface lg:block">
        <div className="mx-auto flex w-full max-w-[1248px] items-center justify-between px-6 py-3.5">
          <Logo />
          <div className="flex items-center gap-3">
            <SearchForm
              action="/busca"
              label="Buscar na intranet"
              placeholder="Buscar na intranet"
              className="w-[260px]"
            />
            <ThemeCycleButton />
            {user ? (
              <>
                <ButtonLink href="/chat" variant="soft" className="relative">
                  Chat
                  {naoLidas > 0 ? (
                    <span className="absolute -top-1.5 -right-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] leading-5 font-bold text-on-primary">
                      {naoLidas}
                      <span className="sr-only"> mensagens não lidas</span>
                    </span>
                  ) : null}
                </ButtonLink>
                <UserMenu user={user} />
                <form action={logout}>
                  <button
                    type="submit"
                    className="rounded-control px-4 py-2.5 text-[14px] leading-[normal] font-semibold text-muted hover:bg-bg hover:text-text"
                  >
                    Sair
                  </button>
                </form>
              </>
            ) : (
              <ButtonLink href="/login" variant="outline">
                Entrar <span aria-hidden>→</span>
              </ButtonLink>
            )}
          </div>
        </div>
      </div>
      <div className="hidden lg:block">
        <MainMenu externos={links} />
      </div>

      {/* Mobile */}
      <div className="flex items-center justify-between border-b border-border bg-surface px-4 pt-3.5 pb-3 lg:hidden">
        <Logo compacto />
        <div className="flex items-center gap-2">
          <Link
            href="/busca"
            aria-label="Buscar na intranet"
            className="inline-flex size-8 items-center justify-center rounded-control text-muted hover:bg-bg"
          >
            <Search size={18} aria-hidden />
          </Link>
          {pacs ? (
            <a
              href={pacs.url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-control bg-primary-soft px-2.5 py-[7px] text-[12px] leading-[normal] font-semibold text-primary-ink"
            >
              PACS <span aria-hidden>↗</span>
              <span className="sr-only"> (abre em nova aba)</span>
            </a>
          ) : null}
          {user ? (
            <Link href="/perfil" aria-label={`Perfil de ${user.nome}`}>
              <Avatar nome={user.nome} size={32} tone="accent" />
            </Link>
          ) : (
            <Link
              href="/login"
              className="rounded-control bg-primary px-3 py-[7px] text-[12px] leading-[normal] font-semibold text-on-primary"
            >
              Entrar
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
