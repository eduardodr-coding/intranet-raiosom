'use client';

import { ErroPagina } from '@/components/ui/erro-pagina';

/** Erro numa página do site: o menu lateral e a busca continuam funcionando. */
export default function Erro({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErroPagina reset={reset} dentroDoApp />;
}
