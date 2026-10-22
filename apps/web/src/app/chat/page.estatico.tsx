import { Suspense } from 'react';
import { Carregando } from '@/features/estatico/base';
import { ChatPagina } from '@/features/estatico/chat';

export default function Pagina() {
  return (
    <Suspense fallback={<Carregando />}>
      <ChatPagina />
    </Suspense>
  );
}
