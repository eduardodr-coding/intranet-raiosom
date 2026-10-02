'use client';

import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';

/**
 * Texto do post limitado a 3 linhas, com "…mais" para expandir no lugar, sem navegar.
 * O conteúdo (com links) vem renderizado do servidor; aqui só se mede se ele foi cortado.
 */
export function TextoExpansivel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [aberto, setAberto] = useState(false);
  const [cortado, setCortado] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || aberto) return;
    const medir = () => setCortado(el.scrollHeight > el.clientHeight + 1);
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, [aberto]);

  return (
    <div className={className}>
      <div className="relative">
        <div ref={ref} className={cn(!aberto && 'line-clamp-3')}>
          {children}
        </div>
        {cortado && !aberto ? (
          // Cobre as reticências do corte no fim da 3ª linha, como "…mais".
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
