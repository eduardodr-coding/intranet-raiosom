import { ServicosAdmin } from '@/features/admin/servicos-admin';
import { getExternalLinks } from '@/lib/data';
import { requirePermission } from '@/lib/session';

export const metadata = { title: 'Serviços' };

export default async function AdminServicos() {
  await requirePermission('directory:write', '/admin/servicos');
  return <ServicosAdmin links={await getExternalLinks()} />;
}
