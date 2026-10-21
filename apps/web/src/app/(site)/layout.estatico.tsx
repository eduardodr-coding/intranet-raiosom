import type { ReactNode } from 'react';
import { ShellDoSite } from '@/features/estatico/shell';

/** Shell do app no site em páginas prontas: a sessão é conferida na API (ver ShellDoSite). */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return <ShellDoSite>{children}</ShellDoSite>;
}
