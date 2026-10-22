import { Suspense } from 'react';
import { Carregando } from '@/features/estatico/base';
import { PublicacaoTela } from '@/features/estatico/site';

export const metadata = { title: 'Publicação' };

export default function Pagina() {
  return (
    <Suspense fallback={<Carregando />}>
      <PublicacaoTela />
    </Suspense>
  );
}
