import type { SessionUser } from '@intranet/shared';
import { House, LayoutGrid, LogOut, type LucideIcon, MessageSquare, Phone } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { logout } from '@/lib/actions/auth';
import { cn } from '@/lib/cn';
import { AvatarPresenca } from './presenca';

const ITENS: { href: string; label: string; Icone: LucideIcon; chat?: boolean }[] = [
  { href: '/chat', label: 'Chat', Icone: MessageSquare, chat: true },
  { href: '/', label: 'Início', Icone: House },
  { href: '/servicos', label: 'Serviços', Icone: LayoutGrid },
  { href: '/ramais', label: 'Ramais', Icone: Phone },
];

const item =
  'relative flex w-[64px] flex-col items-center gap-1 rounded-control py-2 text-[11px] font-semibold transition-colors';

/**
 * Barra de apps do chat (desktop), no padrão da barra lateral do Teams: ícone + rótulo, item
 * ativo com barra vertical na cor da marca e fundo suave, badge de não lidas no Chat.
 */
export function ChatRail({
  user,
  naoLidas = 0,
  chatHref = '/chat',
}: {
  user: SessionUser;
  naoLidas?: number;
  chatHref?: string;
}) {
  return (
    <nav
      aria-label="Aplicativos"
      className="hidden h-full w-[76px] shrink-0 flex-col items-center gap-1 border-r border-border bg-bg py-3 lg:flex"
    >
      <Link
        href="/"
        aria-label="Raio Som Intranet: página inicial"
        className="mb-3 inline-flex size-11 items-center justify-center rounded-control hover:bg-surface"
      >
        <Image
          src="/brand/simbolo-rs.png"
          alt=""
          width={36}
          height={25}
          priority
          className="dark:hidden"
        />
        <Image
          src="/brand/simbolo-rs-branco.png"
          alt=""
          width={36}
          height={25}
          priority
          className="hidden dark:block"
        />
      </Link>
      {ITENS.map(({ href, label, Icone, chat }) => {
        const ativo = !!chat;
        return (
          <Link
            key={href}
            href={chat ? chatHref : href}
            aria-current={ativo ? 'page' : undefined}
            aria-label={chat && naoLidas > 0 ? `Chat, ${naoLidas} mensagens não lidas` : undefined}
            className={cn(
              item,
              ativo
                ? 'bg-primary-soft text-primary-ink before:absolute before:top-2 before:bottom-2 before:-left-1.5 before:w-[3px] before:rounded-full before:bg-primary'
                : 'text-muted hover:bg-surface hover:text-text',
            )}
          >
            <span className="relative">
              <Icone
                size={20}
                strokeWidth={ativo ? 2.2 : 1.8}
                aria-hidden
                className={cn(ativo && 'fill-primary-soft')}
              />
              {chat && naoLidas > 0 ? (
                <span
                  aria-hidden
                  className="absolute -top-1.5 -right-2.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10.5px] leading-[18px] font-bold text-on-primary tabular-nums ring-2 ring-bg"
                >
                  {naoLidas > 99 ? '99+' : naoLidas}
                </span>
              ) : null}
            </span>
            {label}
          </Link>
        );
      })}
      <div className="flex-1" />
      <Link
        href="/perfil"
        aria-label={`Perfil de ${user.nome}, Disponível`}
        className="mb-1 rounded-full p-1 hover:bg-surface"
      >
        {/* TODO(Fase 5): presença do próprio usuário vem da API (aqui: está usando o chat). */}
        <AvatarPresenca nome={user.nome} src={user.avatarUrl} size={34} presenca="DISPONIVEL" />
      </Link>
      <form action={logout}>
        <button type="submit" className={cn(item, 'text-muted hover:bg-surface hover:text-text')}>
          <LogOut size={18} strokeWidth={1.8} aria-hidden />
          Sair
        </button>
      </form>
    </nav>
  );
}
