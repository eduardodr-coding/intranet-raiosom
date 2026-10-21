import { Suspense } from 'react';
import { Carregando } from '@/features/estatico/base';
import { BuscaTela } from '@/features/estatico/site';

export const metadata = { title: 'Busca' };

export default function Pagina() {
  return (
    <Suspense fallback={<Carregando />}>
      <BuscaTela />
    </Suspense>
  );
}
