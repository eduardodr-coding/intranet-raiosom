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

// Ramais e Convênios são as consultas do balcão: ficam nas duas versões, logo após o Início.
// Logado: Chat entra e "Sair" mora no Perfil (sair a um toque é fácil de acionar sem querer).
// Corpo Clínico e os sistemas seguem no Acesso rápido da home.
const VISITANTE: Aba[] = [
  { href: '/', label: 'Início', Icone: House },
  { href: '/ramais', label: 'Ramais', Icone: Phone },
  { href: '/convenios', label: 'Convênios', Icone: FileCheck2 },
  { href: '/corpo-clinico', label: 'Médicos', Icone: Stethoscope },
  { href: '/servicos', label: 'Serviços', Icone: LayoutGrid },
];
const LOGADO: Aba[] = [
  { href: '/', label: 'Início', Icone: House },
  { href: '/ramais', label: 'Ramais', Icone: Phone },
  { href: '/convenios', label: 'Convênios', Icone: FileCheck2 },
  { href: '/chat', label: 'Chat', Icone: MessageSquare },
  { href: '/perfil', label: 'Perfil', Icone: UserRound },
];

// Sem o chat (INTRANET_CHAT=0), a aba volta a ser Médicos.
const LOGADO_SEM_CHAT: Aba[] = LOGADO.map((a) => (a.href === '/chat' ? VISITANTE[3]! : a));

/** Barra de abas do mobile (abaixo de 1024px). */
export function MobileTabBar({
  logado,
  chat,
  naoLidas = 0,
}: {
  logado: boolean;
  /** Flag INTRANET_CHAT. */
  chat: boolean;
  naoLidas?: number;
}) {
  const pathname = usePathname();
  const abas = !logado ? VISITANTE : chat ? LOGADO : LOGADO_SEM_CHAT;
  return (
    <nav
      aria-label="Navegação"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/90 pb-[max(8px,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden"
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
                  'flex flex-col items-center gap-0.5 pt-1.5 pb-1 text-[11px] whitespace-nowrap',
                  ativo ? 'font-semibold text-primary-ink' : 'font-medium text-muted',
                )}
              >
                <span
                  className={cn(
                    'relative inline-flex h-7 w-12 items-center justify-center rounded-full transition-colors',
                    ativo && 'bg-primary-soft',
                  )}
                >
                  <Icone size={20} strokeWidth={ativo ? 2.2 : 1.8} aria-hidden />
                  {badge ? (
                    <span className="absolute -top-0.5 right-1 inline-flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-4 font-semibold text-on-primary">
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
