import { can } from '@intranet/shared';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { Container } from '@/components/layout/container';
import { AdminNav } from '@/features/admin/admin-nav';
import { SECOES_ADMIN } from '@/features/admin/sections';
import { requireSession } from '@/lib/session';

export const metadata = { title: { template: '%s · Administração', default: 'Administração' } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireSession('/admin');
  const secoes = SECOES_ADMIN.filter((s) => can(user.role, s.permissao));
  if (secoes.length === 0) redirect('/sem-permissao');

  return (
    <Container className="lg:flex-row lg:items-start">
      <AdminNav secoes={secoes.map(({ slug, label }) => ({ slug, label }))} />
      <div className="flex min-w-0 flex-1 flex-col gap-4 lg:gap-6">{children}</div>
    </Container>
  );
}
