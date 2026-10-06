import { can } from '@intranet/shared';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { Container } from '@/components/layout/container';
import { AdminNav } from '@/features/admin/admin-nav';
import { SECOES_ADMIN } from '@/features/admin/sections';
import { getSession } from '@/lib/session';

export const metadata = { title: { template: '%s · Administração', default: 'Administração' } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  // Sem login, cada página manda para /login com o próprio caminho em ?next= (o layout não
  // sabe qual seção foi pedida). Aqui só decide se o perfil tem alguma seção.
  const user = await getSession();
  if (!user) return children;
  const secoes = SECOES_ADMIN.filter((s) => can(user.role, s.permissao));
  if (secoes.length === 0) redirect('/sem-permissao');

  return (
    <Container>
      <AdminNav secoes={secoes.map(({ slug, label }) => ({ slug, label }))} />
      <div className="flex min-w-0 flex-col gap-5 lg:gap-6">{children}</div>
    </Container>
  );
}
