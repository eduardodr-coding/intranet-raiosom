import { SobreavisoAdmin } from '@/features/admin/sobreaviso-admin';
import { getPessoasDoChat, getSobreavisos } from '@/lib/data';
import { requirePermission } from '@/lib/session';

export const metadata = { title: 'Sobreaviso' };

export default async function AdminSobreaviso({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission('directory:write', '/admin/sobreaviso');
  // A lista de pessoas (nome e setor) serve para escolher quem fica de sobreaviso.
  const [escala, pessoas, sp] = await Promise.all([
    getSobreavisos(),
    getPessoasDoChat(),
    searchParams,
  ]);
  return <SobreavisoAdmin escala={escala} pessoas={pessoas} abrirNovo={sp.novo === '1'} />;
}
