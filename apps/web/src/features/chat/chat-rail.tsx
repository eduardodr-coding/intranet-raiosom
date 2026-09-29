import type { SessionUser } from '@intranet/shared';
import { House, LayoutGrid, LogOut, type LucideIcon, MessageSquare, Phone } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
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
  'flex w-14 flex-col items-center gap-1 rounded-control py-2 text-[11px] font-medium transition-colors';

/** Barra lateral do chat no desktop. */
export function ChatRail({ user }: { user: SessionUser }) {
  return (
    <nav
      aria-label="Navegação"
      className="hidden h-dvh w-[76px] shrink-0 flex-col items-center gap-1 border-r border-border bg-surface py-4 lg:flex"
    >
      <Link href="/" aria-label="Raio Som Intranet: página inicial" className="mb-4">
        <Image
          src="/brand/simbolo-rs.png"
          alt=""
          width={44}
          height={30}
          priority
          className="dark:hidden"
        />
        <Image
          src="/brand/simbolo-rs-branco.png"
          alt=""
          width={44}
          height={30}
          priority
          className="hidden dark:block"
        />
      </Link>
      {ITENS.map(({ href, label, Icone, ativo }) => (
        <Link
          key={href}
          href={href}
          aria-current={ativo ? 'page' : undefined}
          className={cn(
            item,
            ativo ? 'bg-primary-soft text-primary-ink' : 'text-muted hover:bg-bg hover:text-text',
          )}
        >
          <Icone size={19} strokeWidth={ativo ? 2.1 : 1.8} aria-hidden />
          {label}
        </Link>
      ))}
      <div className="flex-1" />
      <Link href="/perfil" aria-label={`Perfil de ${user.nome}`} className="mb-1">
        <Avatar nome={user.nome} size={34} />
      </Link>
      <form action={logout}>
        <button type="submit" className={cn(item, 'text-muted hover:bg-bg hover:text-text')}>
          <LogOut size={18} strokeWidth={1.8} aria-hidden />
          Sair
        </button>
      </form>
    </nav>
  );
}
