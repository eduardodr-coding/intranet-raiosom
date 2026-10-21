import { Suspense } from 'react';
import { Carregando } from '@/features/estatico/base';
import { BannersTela } from '@/features/estatico/admin';

export const metadata = { title: 'Banners' };

export default function Pagina() {
  return (
    <Suspense fallback={<Carregando />}>
      <BannersTela />
    </Suspense>
  );
}
