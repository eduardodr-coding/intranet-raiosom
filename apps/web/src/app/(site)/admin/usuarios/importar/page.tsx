import { ImportarUsuarios } from '@/features/admin/importar-usuarios';
import { isDemo } from '@/lib/demo';
import { requirePermission } from '@/lib/session';

export const metadata = { title: 'Importar usuários' };

export default async function AdminImportarUsuarios() {
  await requirePermission('user:create', '/admin/usuarios/importar');
  return <ImportarUsuarios demo={isDemo()} />;
}
