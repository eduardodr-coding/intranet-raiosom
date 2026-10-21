import { Suspense } from 'react';
import { Carregando } from '@/features/estatico/base';
import { ConveniosAdminTela } from '@/features/estatico/admin';

export const metadata = { title: 'Convênios' };

export default function Pagina() {
  return (
    <Suspense fallback={<Carregando />}>
      <ConveniosAdminTela />
    </Suspense>
  );
}
