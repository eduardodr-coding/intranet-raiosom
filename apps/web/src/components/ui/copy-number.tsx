'use client';

import { Check } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { copiarTexto } from '@/lib/copiar';

/**
 * Número (ramal) em mono que copia ao clicar, com confirmação animada.
 * Ramais internos não discam pelo navegador, então copiar é o que ajuda.
 */
export function CopyNumber({
  numero,
  rotulo,
  className,
}: {
  numero: string;
  /** Para quem é o ramal (setor ou pessoa): entra no nome acessível do botão. */
  rotulo?: string;
  className?: string;
}) {
  const [estado, setEstado] = useState<'copiado' | 'falhou' | null>(null);
  const copiado = estado === 'copiado';
  return (
    <button
      type="button"
      onClick={async () => {
        setEstado((await copiarTexto(numero)) ? 'copiado' : 'falhou');
        window.setTimeout(() => setEstado(null), 1800);
      }}
      title="Copiar"
      aria-label={rotulo ? `Copiar ramal ${numero}, ${rotulo}` : `Ramal ${numero}. Copiar`}
      className={cn(
        // -my-1 -mr-2 px-2 py-1: o alvo de toque passa de ~20px de altura para ~32px sem mudar o desenho.
        'relative -my-1 -mr-2 inline-flex min-h-8 items-center justify-end rounded-[6px] px-2 py-1 font-semibold text-primary-ink tabular-nums transition-colors hover:text-text',
        className,
      )}
    >
      <span className={cn('transition-all duration-200', estado && 'translate-y-1 opacity-0')}>
        {numero}
      </span>
      <span
        aria-hidden
        className={cn(
          'absolute inset-0 flex items-center justify-end gap-1 text-success-ink transition-all duration-200',
          estado ? 'opacity-100' : '-translate-y-1 opacity-0',
          estado === 'falhou' && 'text-danger-ink',
        )}
      >
        {copiado ? <Check size={14} /> : null}{' '}
        <span className="text-[11px]">{copiado ? 'copiado' : 'não copiou'}</span>
      </span>
      <span role="status" className="sr-only">
        {copiado ? 'Ramal copiado' : estado === 'falhou' ? 'Não foi possível copiar' : ''}
      </span>
    </button>
  );
}
