import { EventosAdmin } from '@/features/admin/eventos-admin';
import { getEventosAdmin } from '@/lib/data';
import { requirePermission } from '@/lib/session';

export const metadata = { title: 'Eventos' };

export default async function AdminEventos({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission('directory:write', '/admin/eventos');
  const [eventos, sp] = await Promise.all([getEventosAdmin(), searchParams]);
  return <EventosAdmin eventos={eventos} abrirNovo={sp.novo === '1'} />;
}
