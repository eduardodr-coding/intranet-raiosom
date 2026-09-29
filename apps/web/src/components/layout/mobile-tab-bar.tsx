'use client';

import {
  FileCheck2,
  House,
  LayoutGrid,
  type LucideIcon,
  MessageSquare,
  Phone,
  Stethoscope,
  UserRound,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';
import { isActive } from '@/lib/nav';

interface Aba {
  href: string;
  label: string;
  Icone: LucideIcon;
}

// Logado: Chat entra e "Sair" vira "Perfil" (sair a um toque é fácil de acionar sem querer).
const VISITANTE: Aba[] = [
  { href: '/', label: 'Início', Icone: House },
  { href: '/convenios', label: 'Convênios', Icone: FileCheck2 },
  { href: '/corpo-clinico', label: 'Médicos', Icone: Stethoscope },
  { href: '/servicos', label: 'Serviços', Icone: LayoutGrid },
  { href: '/ramais', label: 'Ramais', Icone: Phone },
];
const LOGADO: Aba[] = [
  { href: '/', label: 'Início', Icone: House },
  { href: '/chat', label: 'Chat', Icone: MessageSquare },
  { href: '/servicos', label: 'Serviços', Icone: LayoutGrid },
  { href: '/ramais', label: 'Ramais', Icone: Phone },
  { href: '/perfil', label: 'Perfil', Icone: UserRound },
];

/** Barra de abas do mobile (abaixo de 1024px). */
export function MobileTabBar({ logado, naoLidas = 0 }: { logado: boolean; naoLidas?: number }) {
  const pathname = usePathname();
  const abas = logado ? LOGADO : VISITANTE;
  return (
    <nav
      aria-label="Navegação"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface pb-[max(8px,env(safe-area-inset-bottom))] lg:hidden"
    >
      <ul className="flex">
        {abas.map(({ href, label, Icone }) => {
          const ativo = isActive(pathname, href);
          const badge = href === '/chat' && naoLidas > 0;
          return (
            <li key={href} className="min-w-0 flex-1">
              <Link
                href={href}
                aria-current={ativo ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center gap-1 pt-2 pb-1 text-[11px] whitespace-nowrap',
                  ativo ? 'font-semibold text-primary-ink' : 'font-medium text-muted',
                )}
              >
                <span className="relative">
                  <Icone size={21} strokeWidth={ativo ? 2.2 : 1.8} aria-hidden />
                  {badge ? (
                    <span className="absolute -top-1 -right-2.5 inline-flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-4 font-semibold text-on-primary">
                      {naoLidas}
                      <span className="sr-only"> mensagens não lidas</span>
                    </span>
                  ) : null}
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
