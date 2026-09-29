'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';

export function AdminNav({ secoes }: { secoes: { slug: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Administração" className="lg:sticky lg:top-36 lg:w-56 lg:shrink-0">
      <p className="mb-2 hidden text-[11px] font-semibold tracking-[0.88px] text-muted lg:block">
        ADMINISTRAÇÃO
      </p>
      <ul className="-mx-4 scrollbar-none flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0">
        {secoes.map((s) => {
          const href = `/admin/${s.slug}`;
          const ativo = pathname === href;
          return (
            <li key={s.slug} className="shrink-0">
              <Link
                href={href}
                aria-current={ativo ? 'page' : undefined}
                className={cn(
                  'block rounded-control px-3 py-2 text-[14px] font-medium whitespace-nowrap transition-colors',
                  ativo
                    ? 'bg-primary-soft font-semibold text-primary-ink'
                    : 'border border-border bg-surface text-muted hover:text-text lg:border-transparent lg:bg-transparent',
                )}
              >
                {s.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
