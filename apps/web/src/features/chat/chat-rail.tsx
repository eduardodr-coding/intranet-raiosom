import type { SessionUser } from '@intranet/shared';
import Link from 'next/link';
import { Avatar } from '@/components/ui/avatar';
import { logout } from '@/lib/actions/auth';
import { cn } from '@/lib/cn';

const ITENS = [
  { href: '/chat', sigla: 'CH', label: 'Chat', ativo: true },
  { href: '/', sigla: 'IN', label: 'Início', ativo: false },
  { href: '/servicos', sigla: 'SV', label: 'Serviços', ativo: false },
  { href: '/ramais', sigla: 'RM', label: 'Ramais', ativo: false },
];

const item =
  'flex w-16 flex-col items-center gap-1 rounded-[10px] py-2 text-[11px] leading-[normal] font-medium text-on-primary';
const bloco =
  'inline-flex size-[30px] items-center justify-center rounded-control text-[12px] font-bold text-on-primary';

/** Barra lateral escura do chat no desktop (Figma D/Chat, token rail). */
export function ChatRail({ user }: { user: SessionUser }) {
  return (
    <nav
      aria-label="Navegação"
      className="hidden h-dvh w-20 shrink-0 flex-col items-center gap-1.5 bg-rail py-4 lg:flex"
    >
      <Link
        href="/"
        aria-label="Raio Som Intranet: página inicial"
        className="mb-3 inline-flex size-10 items-center justify-center rounded-[11px] bg-accent text-[13px] font-bold text-on-primary"
      >
        RS
      </Link>
      {ITENS.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          aria-current={i.ativo ? 'page' : undefined}
          className={cn(item, i.ativo ? 'bg-primary' : 'hover:bg-primary-dark')}
        >
          <span aria-hidden className={cn(bloco, i.ativo ? 'bg-accent' : 'bg-primary-dark')}>
            {i.sigla}
          </span>
          {i.label}
        </Link>
      ))}
      <div className="flex-1" />
      <Link href="/perfil" aria-label={`Perfil de ${user.nome}`}>
        <Avatar nome={user.nome} size={36} tone="accent" />
      </Link>
      <form action={logout}>
        <button type="submit" className={cn(item, 'hover:bg-primary-dark')}>
          <span aria-hidden className={cn(bloco, 'bg-primary-dark')}>
            SA
          </span>
          Sair
        </button>
      </form>
    </nav>
  );
}
