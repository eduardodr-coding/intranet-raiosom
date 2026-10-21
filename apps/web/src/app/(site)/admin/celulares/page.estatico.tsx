import { Suspense } from 'react';
import { Carregando } from '@/features/estatico/base';
import { CelularesTela } from '@/features/estatico/admin';

export const metadata = { title: 'Celulares internos' };

export default function Pagina() {
  return (
    <Suspense fallback={<Carregando />}>
      <CelularesTela />
    </Suspense>
  );
}
