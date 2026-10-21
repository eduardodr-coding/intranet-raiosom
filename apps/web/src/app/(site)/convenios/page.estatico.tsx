import { Suspense } from 'react';
import { Carregando } from '@/features/estatico/base';
import { ConveniosTela } from '@/features/estatico/site';

export const metadata = { title: 'Convênios' };

export default function Pagina() {
  return (
    <Suspense fallback={<Carregando />}>
      <ConveniosTela />
    </Suspense>
  );
}
