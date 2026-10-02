import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import SiteLayout from '../(site)/layout';

/** Rotas de pré-visualização (dados de exemplo). Só existem fora de produção. */
export default async function DevLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === 'production') notFound();
  return <SiteLayout>{children}</SiteLayout>;
}
