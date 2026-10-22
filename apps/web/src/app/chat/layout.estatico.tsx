import type { ReactNode } from 'react';
import { ShellDoChat } from '@/features/estatico/shell';

export const metadata = { title: 'Chat' };

/** O chat no site em páginas prontas: a sessão vem da API (ver ShellDoChat). */
export default function ChatLayout({ children }: { children: ReactNode }) {
  return <ShellDoChat>{children}</ShellDoChat>;
}
