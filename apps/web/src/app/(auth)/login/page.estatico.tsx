import { Suspense } from 'react';
import { Carregando } from '@/features/estatico/base';
import { LoginTela } from '@/features/estatico/site';

export const metadata = { title: 'Entrar' };

export default function Pagina() {
  return (
    <Suspense fallback={<Carregando />}>
      <LoginTela />
    </Suspense>
  );
}
