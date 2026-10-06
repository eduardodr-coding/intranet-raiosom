'use client';

import { LayoutDashboard } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';
import { ICONE_SECAO } from './icones';

/**
 * Seções do painel no celular e tablet: fila rolável de abas. No desktop as seções abrem na
 * própria barra lateral, sob "Gestão".
 */
export function AdminNav({ secoes }: { secoes: { slug: string; label: string }[] }) {
  const pathname = usePathname();
  const itens = [{ slug: '', label: 'Visão geral' }, ...secoes];
  return (
    <nav aria-label="Seções da administração" className="lg:hidden">
      <ul className="-mx-4 scrollbar-none flex gap-1.5 overflow-x-auto mask-r-from-90% px-4 sm:-mx-6 sm:px-6">
        {itens.map((s) => {
          const href = s.slug ? `/admin/${s.slug}` : '/admin';
          const ativo = pathname === href;
          const Icone = s.slug ? ICONE_SECAO[s.slug] : LayoutDashboard;
          return (
            <li key={s.slug || 'inicio'} className="shrink-0">
              <Link
                href={href}
                aria-current={ativo ? 'page' : undefined}
                className={cn(
                  'flex h-9 items-center gap-2 rounded-control border px-3 text-[13.5px] font-medium whitespace-nowrap transition-colors',
                  ativo
                    ? 'border-transparent bg-primary-soft text-primary-ink'
                    : 'border-border bg-surface text-muted hover:text-text',
                )}
              >
                {Icone ? <Icone size={15} strokeWidth={ativo ? 2.2 : 1.8} aria-hidden /> : null}
                {s.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
