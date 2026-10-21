import type { ReactNode } from 'react';
import { AdminLayoutCliente } from '@/features/estatico/admin';

export const metadata = { title: { template: '%s · Administração', default: 'Administração' } };

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminLayoutCliente>{children}</AdminLayoutCliente>;
}
