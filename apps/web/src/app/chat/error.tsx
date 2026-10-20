'use client';

import { ErroPagina } from '@/components/ui/erro-pagina';

export default function Erro({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex-1">
      <ErroPagina reset={reset} dentroDoApp />
    </div>
  );
}
