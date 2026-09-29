import { ConveniosAdmin } from '@/features/admin/convenios-admin';
import { getConvenios } from '@/lib/data';
import { requirePermission } from '@/lib/session';

export const metadata = { title: 'Convênios' };

export default async function AdminConvenios({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission('directory:write', '/admin/convenios');
  const [convenios, sp] = await Promise.all([getConvenios(), searchParams]);
  return <ConveniosAdmin convenios={convenios} abrirNovo={sp.novo === '1'} />;
}
