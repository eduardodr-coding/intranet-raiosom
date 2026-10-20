'use client';

import { ErroPagina } from '@/components/ui/erro-pagina';

export default function Erro({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="conteudo">
      <ErroPagina reset={reset} />
    </main>
  );
}
