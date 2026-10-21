import { Suspense } from 'react';
import { Carregando } from '@/features/estatico/base';
import { CorpoClinicoTela } from '@/features/estatico/site';

export const metadata = { title: 'Corpo Clínico' };

export default function Pagina() {
  return (
    <Suspense fallback={<Carregando />}>
      <CorpoClinicoTela />
    </Suspense>
  );
}
