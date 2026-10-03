import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';

/** Rotas de pré-visualização (dados de exemplo). Só existem fora de produção. */
export default function DevLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === 'production') notFound();
  return children;
}
