import { Suspense } from 'react';
import { Carregando } from '@/features/estatico/base';
import { SobreavisoTela } from '@/features/estatico/admin';

export const metadata = { title: 'Sobreaviso' };

export default function Pagina() {
  return (
    <Suspense fallback={<Carregando />}>
      <SobreavisoTela />
    </Suspense>
  );
}
