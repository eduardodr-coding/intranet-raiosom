import { Suspense } from 'react';
import { Carregando } from '@/features/estatico/base';
import { RamaisAdminTela } from '@/features/estatico/admin';

export const metadata = { title: 'Ramais' };

export default function Pagina() {
  return (
    <Suspense fallback={<Carregando />}>
      <RamaisAdminTela />
    </Suspense>
  );
}
