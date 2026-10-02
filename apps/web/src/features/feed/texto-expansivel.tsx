'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { Linkify } from './linkify';

/**
 * Texto do post limitado a 3 linhas, com "…mais" para expandir no lugar, sem navegar.
 * Fechado, as quebras de linha viram espaço: a 3ª linha sempre tem texto e o "…mais"
 * cobre as reticências dela. Aberto (ou curto), o texto volta com os parágrafos originais.
 */
export function TextoExpansivel({ texto, className }: { texto: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [aberto, setAberto] = useState(false);
  // null = ainda não medido (servidor e 1º render): mostra a versão cortada.
  const [cortado, setCortado] = useState<boolean | null>(null);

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
        <p className="whitespace-pre-line">
          <Linkify texto={texto} />
        </p>
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="relative">
        <p ref={ref} className="line-clamp-3">
          <Linkify texto={texto.replace(/\s*\n+\s*/g, ' ')} />
        </p>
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
