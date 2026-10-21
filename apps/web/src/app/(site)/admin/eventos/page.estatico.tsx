import { Suspense } from 'react';
import { Carregando } from '@/features/estatico/base';
import { EventosTela } from '@/features/estatico/admin';

export const metadata = { title: 'Eventos' };

export default function Pagina() {
  return (
    <Suspense fallback={<Carregando />}>
      <EventosTela />
    </Suspense>
  );
}
