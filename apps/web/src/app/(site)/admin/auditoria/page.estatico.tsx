import { Suspense } from 'react';
import { Carregando } from '@/features/estatico/base';
import { AuditoriaTela } from '@/features/estatico/admin';

export const metadata = { title: 'Auditoria' };

export default function Pagina() {
  return (
    <Suspense fallback={<Carregando />}>
      <AuditoriaTela />
    </Suspense>
  );
}
