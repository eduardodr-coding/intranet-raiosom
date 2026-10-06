import { CelularesAdmin } from '@/features/admin/celulares-admin';
import { getCelulares } from '@/lib/data';
import { requirePermission } from '@/lib/session';

export const metadata = { title: 'Celulares internos' };

export default async function AdminCelulares({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission('directory:write', '/admin/celulares');
  const [celulares, sp] = await Promise.all([getCelulares(), searchParams]);
  return <CelularesAdmin celulares={celulares} abrirNovo={sp.novo === '1'} />;
}
