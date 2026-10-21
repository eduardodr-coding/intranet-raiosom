import { PerfilPagina } from '@/features/paginas/perfil';
import { requireSession } from '@/lib/session';

export const metadata = { title: 'Meu perfil' };

export default async function Perfil() {
  return <PerfilPagina user={await requireSession('/perfil')} />;
}
