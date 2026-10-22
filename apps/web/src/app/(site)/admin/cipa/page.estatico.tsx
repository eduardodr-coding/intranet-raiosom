import { Suspense } from 'react';
import { Carregando } from '@/features/estatico/base';
import { EquipeAdminTela } from '@/features/estatico/admin';

export const metadata = { title: 'CIPA' };

export default function Pagina() {
  return (
    <Suspense fallback={<Carregando />}>
      <EquipeAdminTela equipe="CIPA" />
    </Suspense>
  );
}
