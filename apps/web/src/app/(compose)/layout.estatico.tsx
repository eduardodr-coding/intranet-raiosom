import type { ReactNode } from 'react';
import { ShellDoCompose } from '@/features/estatico/shell';

/** Telas de criar publicação no site em páginas prontas: a sessão vem da API. */
export default function ComposeLayout({ children }: { children: ReactNode }) {
  return <ShellDoCompose>{children}</ShellDoCompose>;
}
