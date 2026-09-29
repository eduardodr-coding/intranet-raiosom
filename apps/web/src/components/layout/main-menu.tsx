'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';
import { isActive, MENU_PRINCIPAL } from '@/lib/nav';

/** Navegação principal: o item ativo fica em azul com sublinhado. */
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
                  'relative flex h-full items-center px-3 text-[14px] font-medium whitespace-nowrap transition-colors',
                  ativo ? 'text-primary-ink' : 'text-muted hover:text-text',
                )}
              >
                <span className="xl:hidden">{m.curto}</span>
                <span className="hidden xl:inline">{m.label}</span>
                {ativo ? (
                  <span
                    aria-hidden
                    className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-primary"
                  />
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
