import { UsersAdmin } from '@/features/admin/users-admin';
import { getSetores, getUsuariosAdmin } from '@/lib/data';
import { requirePermission } from '@/lib/session';

export const metadata = { title: 'Usuários' };

export default async function AdminUsuarios() {
  const eu = await requirePermission('user:read', '/admin/usuarios');
  const [usuarios, setores] = await Promise.all([getUsuariosAdmin(), getSetores()]);
  return <UsersAdmin eu={eu} usuarios={usuarios} setores={setores} />;
}
