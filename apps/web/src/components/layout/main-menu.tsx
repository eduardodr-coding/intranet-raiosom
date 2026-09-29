'use client';

import type { ExternalLinkDTO } from '@intranet/shared';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';
import { isActive, MENU_PRINCIPAL } from '@/lib/nav';

const item =
  'inline-flex items-center px-[18px] py-[15px] text-[15px] leading-[normal] text-on-primary transition-colors hover:bg-primary-dark';

/** Barra azul do desktop. Webmail e PACS vêm de external_links (no_menu = true). */
export function MainMenu({ externos }: { externos: ExternalLinkDTO[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Principal" className="bg-primary">
      <div className="mx-auto w-full max-w-[1248px] px-6">
        <ul className="-mx-[18px] flex">
          {MENU_PRINCIPAL.map((m) => {
            const ativo = isActive(pathname, m.href);
            return (
              <li key={m.href}>
                <Link
                  href={m.href}
                  aria-current={ativo ? 'page' : undefined}
                  className={cn(item, ativo ? 'bg-primary-dark font-semibold' : 'font-medium')}
                >
                  {m.label}
                </Link>
              </li>
            );
          })}
          {externos
            .filter((l) => l.noMenu && l.url)
            .map((l) => (
              <li key={l.chave}>
                <a
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(item, 'font-medium')}
                >
                  {l.titulo}
                  <span aria-hidden>&nbsp;↗</span>
                  <span className="sr-only"> (abre em nova aba)</span>
                </a>
              </li>
            ))}
        </ul>
      </div>
    </nav>
  );
}
