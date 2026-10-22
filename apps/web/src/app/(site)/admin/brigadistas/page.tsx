import { ShieldCheck } from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';
import { requirePermission } from '@/lib/session';

export const metadata = { title: 'Brigadistas' };

export default async function Pagina() {
  await requirePermission('equipe:write', '/admin/brigadistas');
  return (
    <EmptyState
      icone={<ShieldCheck size={20} aria-hidden />}
      titulo="Disponível no sistema publicado"
      descricao="O cadastro grava no banco real e por isso só funciona no site publicado, não na demonstração."
    />
  );
}
