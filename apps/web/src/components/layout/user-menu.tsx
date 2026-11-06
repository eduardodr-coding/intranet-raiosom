'use client';

import { can, type SessionUser } from '@intranet/shared';
import { ChevronsUpDown, KeyRound, LogOut, Phone, Settings, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { logout } from '@/lib/actions/auth';
import { cn } from '@/lib/cn';
import { linhaDoPerfil } from '@/lib/perfil';
import { Avatar } from '../ui/avatar';
import { ThemeSegmented } from './theme';

const itemMenu =
  'flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[13.5px] font-medium text-text transition-colors hover:bg-bg focus-visible:bg-bg';

/**
 * Conta no rodapé da barra lateral: avatar, nome e perfil. O menu abre para cima com perfil,
 * senha, administração, tema e sair. Compacta (chat): só o avatar.
 */
export function UserMenu({ user, compacta = false }: { user: SessionUser; compacta?: boolean }) {
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const podeAdmin = can(user.role, 'user:read') || can(user.role, 'directory:write');

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setAberto(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAberto(false);
    };
    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', fora);
      document.removeEventListener('keydown', esc);
    };
  }, [aberto]);

  const fechar = () => setAberto(false);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={aberto}
        aria-controls={menuId}
        aria-label={compacta ? `Conta de ${user.nome}` : undefined}
        onClick={() => setAberto((v) => !v)}
        className={cn(
          'flex w-full items-center gap-2.5 rounded-control text-left transition-colors hover:bg-bg',
          compacta ? 'justify-center p-1.5' : 'p-2',
          aberto && 'bg-bg',
        )}
      >
        <Avatar nome={user.nome} src={user.avatarUrl} size={compacta ? 34 : 32} />
        {compacta ? null : (
          <>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-titulo text-[13.5px] leading-tight font-semibold text-text">
                {user.nome}
              </span>
              <span className="truncate text-[12px] leading-tight text-muted">
                {linhaDoPerfil(user)}
              </span>
            </span>
            <ChevronsUpDown size={15} aria-hidden className="shrink-0 text-muted" />
          </>
        )}
      </button>

      {aberto ? (
        <div
          id={menuId}
          className={cn(
            'absolute bottom-full z-50 mb-2 w-64 origin-bottom-left animate-modal rounded-card border border-border bg-raised p-1.5 shadow-raised',
            compacta ? 'left-0' : 'left-0 w-[264px]',
          )}
        >
          <Link href="/perfil" className={itemMenu} onClick={fechar}>
            <UserRound size={16} aria-hidden className="text-muted" /> Meu perfil
          </Link>
          <Link href="/meus-contatos" className={itemMenu} onClick={fechar}>
            <Phone size={16} aria-hidden className="text-muted" /> Meus contatos
          </Link>
          <Link href="/trocar-senha" className={itemMenu} onClick={fechar}>
            <KeyRound size={16} aria-hidden className="text-muted" /> Trocar senha
          </Link>
          {podeAdmin ? (
            <Link href="/admin" className={itemMenu} onClick={fechar}>
              <Settings size={16} aria-hidden className="text-muted" /> Administração
            </Link>
          ) : null}
          <p className="px-2.5 pt-2.5 pb-1.5 text-[12px] font-medium text-muted">Tema</p>
          <ThemeSegmented className="mx-1" />
          <div className="my-1.5 border-t border-border" />
          <form action={logout}>
            <button type="submit" className={cn(itemMenu, 'text-danger-ink')}>
              <LogOut size={16} aria-hidden /> Sair
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
