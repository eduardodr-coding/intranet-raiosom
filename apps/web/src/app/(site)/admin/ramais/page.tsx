import { RamaisAdmin } from '@/features/admin/ramais-admin';
import { getRamais, getSetores } from '@/lib/data';
import { requirePermission } from '@/lib/session';

export const metadata = { title: 'Ramais' };

export default async function AdminRamais({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission('directory:write', '/admin/ramais');
  const [ramais, setores, sp] = await Promise.all([getRamais(), getSetores(), searchParams]);
  return <RamaisAdmin ramais={ramais} setores={setores} abrirNovo={sp.novo === '1'} />;
}
