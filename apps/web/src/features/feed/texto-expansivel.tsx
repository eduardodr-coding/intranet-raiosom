'use client';

import { ehTextoRico } from '@intranet/shared';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { lerRico } from '@/lib/texto-rico';
import { Linkify } from './linkify';
import { CLASSES_RICO, nodosParaReact } from './texto-rico';

/**
 * Texto do post limitado a 3 linhas, com "…mais" para expandir no lugar, sem navegar.
 * Texto formatado (negrito, cor, listas...) é mostrado com a formatação; as publicações antigas, em
 * texto puro, continuam como eram: fechado, as quebras de linha viram espaço e a 3ª linha sempre
 * tem texto, com o "…mais" cobrindo as reticências dela.
 */
export function TextoExpansivel({ texto, className }: { texto: string; className?: string }) {
  const rico = ehTextoRico(texto);
  const ref = useRef<HTMLDivElement>(null);
  const [aberto, setAberto] = useState(false);
  // null = ainda não medido (servidor e 1º render): mostra a versão cortada.
  const [cortado, setCortado] = useState<boolean | null>(null);
  const corpo = useMemo(() => (rico ? nodosParaReact(lerRico(texto)) : null), [rico, texto]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () => setCortado(el.scrollHeight > el.clientHeight + 1);
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  if (aberto || cortado === false) {
    return (
      <div className={className}>
        {corpo ? (
          <div className={CLASSES_RICO}>{corpo}</div>
        ) : (
          <p className="whitespace-pre-line">
            <Linkify texto={texto} />
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="relative">
        {corpo ? (
          <div ref={ref} className={cn(CLASSES_RICO, 'max-h-[4.8em] overflow-hidden')}>
            {corpo}
          </div>
        ) : (
          <div ref={ref} className="line-clamp-3">
            <Linkify texto={texto.replace(/\s*\n+\s*/g, ' ')} />
          </div>
        )}
        {cortado ? (
          <button
            type="button"
            onClick={() => setAberto(true)}
            aria-expanded={false}
            className="absolute right-0 bottom-0 bg-surface pl-1.5 font-semibold text-muted shadow-[-14px_0_10px_-2px_var(--surface)] hover:text-primary-ink hover:underline"
          >
            …mais
          </button>
        ) : null}
      </div>
    </div>
  );
}
