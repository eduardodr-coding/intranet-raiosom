import { Suspense } from 'react';
import { Carregando } from '@/features/estatico/base';
import { RamaisTela } from '@/features/estatico/site';

export const metadata = { title: 'Ramais e Contatos' };

export default function Pagina() {
  return (
    <Suspense fallback={<Carregando />}>
      <RamaisTela />
    </Suspense>
  );
}
