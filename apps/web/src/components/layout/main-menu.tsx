'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';
import { isActive, MENU_PRINCIPAL } from '@/lib/nav';

/**
 * Navegação principal dentro da faixa escura. O item ativo ganha a linha verde-água
 * na base do cabeçalho; os outros mostram a linha crescendo no hover.
 */
export function MainMenu({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Principal" className={cn('h-full', className)}>
      <ul className="flex h-full items-stretch">
        {MENU_PRINCIPAL.map((m) => {
          const ativo = isActive(pathname, m.href);
          return (
            <li key={m.href} className="h-full">
              <Link
                href={m.href}
                aria-current={ativo ? 'page' : undefined}
                className={cn(
                  'group relative flex h-full items-center px-3 text-[14px] font-medium whitespace-nowrap transition-colors duration-200 2xl:px-4',
                  ativo ? 'text-on-primary' : 'text-on-primary/65 hover:text-on-primary',
                )}
              >
                <span className="xl:hidden">{m.curto}</span>
                <span className="hidden xl:inline">{m.label}</span>
                <span
                  aria-hidden
                  className={cn(
                    'absolute inset-x-3 bottom-0 h-[2px] origin-left bg-accent transition-transform duration-300 ease-out 2xl:inset-x-4',
                    ativo
                      ? 'scale-x-100'
                      : 'scale-x-0 group-hover:scale-x-100 group-hover:bg-on-primary/40',
                  )}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
