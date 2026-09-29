'use client';

import { can, type SessionUser } from '@intranet/shared';
import { ChevronDown, KeyRound, LogOut, Settings, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { logout } from '@/lib/actions/auth';
import { cn } from '@/lib/cn';
import { linhaDoPerfil } from '@/lib/perfil';
import { Avatar } from '../ui/avatar';
import { ThemeSegmented } from './theme';

const itemMenu =
  'flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[14px] font-medium text-text hover:bg-bg';

/** Avatar + nome no cabeçalho desktop, com menu: perfil, tema, senha, administração e sair. */
export function UserMenu({ user }: { user: SessionUser }) {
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

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={aberto}
        aria-controls={menuId}
        onClick={() => setAberto((v) => !v)}
        className="flex items-center gap-2.5 rounded-control pr-1.5 hover:bg-bg"
      >
        <Avatar nome={user.nome} size={36} tone="accent" />
        <span className="flex flex-col text-left leading-[normal]">
          <span className="text-[13px] font-semibold text-text">{user.nome}</span>
          <span className="text-[12px] text-muted">{linhaDoPerfil(user)}</span>
        </span>
        <ChevronDown size={16} aria-hidden className="text-muted" />
      </button>

      {aberto ? (
        <div
          id={menuId}
          className="absolute top-full right-0 z-50 mt-2 w-72 rounded-card border border-border bg-surface p-2 shadow-lg"
        >
          <Link href="/perfil" className={itemMenu} onClick={() => setAberto(false)}>
            <UserRound size={16} aria-hidden className="text-muted" /> Meu perfil
          </Link>
          <Link href="/trocar-senha" className={itemMenu} onClick={() => setAberto(false)}>
            <KeyRound size={16} aria-hidden className="text-muted" /> Trocar senha
          </Link>
          {podeAdmin ? (
            <Link href="/admin" className={itemMenu} onClick={() => setAberto(false)}>
              <Settings size={16} aria-hidden className="text-muted" /> Administração
            </Link>
          ) : null}
          <div className="my-2 border-t border-border" />
          <p className="px-2.5 pb-1.5 text-[12px] font-semibold text-muted">Tema</p>
          <ThemeSegmented className="mx-1" />
          <div className="my-2 border-t border-border" />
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
