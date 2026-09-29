'use client';

import { Check } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/cn';

/**
 * Número (ramal) em mono que copia ao clicar, com confirmação animada.
 * Ramais internos não discam pelo navegador, então copiar é o que ajuda.
 */
export function CopyNumber({ numero, className }: { numero: string; className?: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard?.writeText(numero);
        setCopiado(true);
        window.setTimeout(() => setCopiado(false), 1400);
      }}
      title="Copiar"
      aria-label={`Ramal ${numero}. Copiar`}
      className={cn(
        'relative inline-flex items-center justify-end font-mono font-semibold text-primary-ink tabular-nums transition-colors hover:text-text',
        className,
      )}
    >
      <span className={cn('transition-all duration-200', copiado && 'translate-y-1 opacity-0')}>
        {numero}
      </span>
      <span
        aria-hidden
        className={cn(
          'absolute inset-0 flex items-center justify-end gap-1 text-success-ink transition-all duration-200',
          copiado ? 'opacity-100' : '-translate-y-1 opacity-0',
        )}
      >
        <Check size={14} /> <span className="text-[11px]">copiado</span>
      </span>
      <span role="status" className="sr-only">
        {copiado ? 'Ramal copiado' : ''}
      </span>
    </button>
  );
}
