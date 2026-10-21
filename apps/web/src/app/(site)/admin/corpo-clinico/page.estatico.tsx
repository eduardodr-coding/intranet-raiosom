import { Suspense } from 'react';
import { Carregando } from '@/features/estatico/base';
import { MedicosAdminTela } from '@/features/estatico/admin';

export const metadata = { title: 'Corpo Clínico' };

export default function Pagina() {
  return (
    <Suspense fallback={<Carregando />}>
      <MedicosAdminTela />
    </Suspense>
  );
}
