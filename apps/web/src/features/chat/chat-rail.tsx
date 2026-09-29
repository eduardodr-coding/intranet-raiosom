import type { SessionUser } from '@intranet/shared';
import { House, LayoutGrid, LogOut, type LucideIcon, MessageSquare, Phone } from 'lucide-react';
import Link from 'next/link';
import { LogoMark } from '@/components/brand/logo-mark';
import { Avatar } from '@/components/ui/avatar';
import { logout } from '@/lib/actions/auth';
import { cn } from '@/lib/cn';

const ITENS: { href: string; label: string; Icone: LucideIcon; ativo: boolean }[] = [
  { href: '/chat', label: 'Chat', Icone: MessageSquare, ativo: true },
  { href: '/', label: 'Início', Icone: House, ativo: false },
  { href: '/servicos', label: 'Serviços', Icone: LayoutGrid, ativo: false },
  { href: '/ramais', label: 'Ramais', Icone: Phone, ativo: false },
];

const item =
  'relative flex w-14 flex-col items-center gap-1 rounded-control py-2 text-[10.5px] font-medium transition-colors';

/** Barra lateral escura do chat no desktop. */
export function ChatRail({ user }: { user: SessionUser }) {
  return (
    <nav
      aria-label="Navegação"
      className="hidden h-dvh w-[72px] shrink-0 flex-col items-center gap-1 bg-rail py-4 text-on-primary lg:flex"
    >
      <Link href="/" aria-label="Raio Som Intranet: página inicial" className="mb-4">
        <LogoMark className="size-9" />
      </Link>
      {ITENS.map(({ href, label, Icone, ativo }) => (
        <Link
          key={href}
          href={href}
          aria-current={ativo ? 'page' : undefined}
          className={cn(
            item,
            ativo ? 'bg-on-primary/10 text-on-primary' : 'text-on-primary/55 hover:text-on-primary',
          )}
        >
          {ativo ? (
            <span
              aria-hidden
              className="absolute top-2 bottom-2 -left-2 w-[3px] rounded-r bg-accent"
            />
          ) : null}
          <Icone
            size={19}
            strokeWidth={ativo ? 2.1 : 1.7}
            aria-hidden
            className={cn(ativo && 'text-accent')}
          />
          {label}
        </Link>
      ))}
      <div className="flex-1" />
      <Link href="/perfil" aria-label={`Perfil de ${user.nome}`} className="mb-1">
        <Avatar nome={user.nome} size={34} tone="accent" />
      </Link>
      <form action={logout}>
        <button type="submit" className={cn(item, 'text-on-primary/55 hover:text-on-primary')}>
          <LogOut size={18} strokeWidth={1.7} aria-hidden />
          Sair
        </button>
      </form>
    </nav>
  );
}
