import { MedicosAdmin } from '@/features/admin/medicos-admin';
import { getMedicosAdmin } from '@/lib/data';
import { requirePermission } from '@/lib/session';

export const metadata = { title: 'Corpo Clínico' };

/** Só Supervisor e Admin (directory:write). A API repete a checagem na Fase 3. */
export default async function AdminCorpoClinico({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission('directory:write', '/admin/corpo-clinico');
  const [medicos, sp] = await Promise.all([getMedicosAdmin(), searchParams]);
  return <MedicosAdmin medicos={medicos} abrirNovo={sp.novo === '1'} />;
}
