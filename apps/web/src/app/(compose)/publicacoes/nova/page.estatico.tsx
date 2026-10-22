import { Suspense } from 'react';
import { Carregando } from '@/features/estatico/base';
import { NovaPublicacaoTela } from '@/features/estatico/site';

export const metadata = { title: 'Criar publicação' };

export default function Pagina() {
  return (
    <Suspense fallback={<Carregando />}>
      <NovaPublicacaoTela />
    </Suspense>
  );
}
