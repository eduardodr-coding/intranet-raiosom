'use client';

import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';

export type TomToast = 'sucesso' | 'info' | 'erro';

interface Toast {
  id: number;
  texto: string;
  tom: TomToast;
}

const EVENTO = 'intranet:toast';
let proximo = 1;

/** Confirma uma ação com um aviso passageiro no canto da tela (o mesmo em todo o app). */
export function toast(texto: string, tom: TomToast = 'sucesso') {
  window.dispatchEvent(new CustomEvent<Toast>(EVENTO, { detail: { id: proximo++, texto, tom } }));
}

const ICONE = { sucesso: CircleCheck, info: Info, erro: CircleAlert } as const;
const COR = {
  sucesso: 'text-success-ink',
  info: 'text-primary-ink',
  erro: 'text-danger-ink',
} as const;

/** Pilha de avisos. Montada uma vez no layout raiz; anunciada ao leitor de tela. */
export function Toaster() {
  const [lista, setLista] = useState<Toast[]>([]);
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const novo = (e: Event) => {
      const t = (e as CustomEvent<Toast>).detail;
      setLista((l) => [...l.slice(-2), t]);
      // Erro fica mais tempo na tela: quem está lendo ou digitando precisa de tempo para ver.
      window.setTimeout(
        () => setLista((l) => l.filter((x) => x.id !== t.id)),
        t.tom === 'erro' ? 9000 : 5500,
      );
    };
    window.addEventListener(EVENTO, novo);
    return () => window.removeEventListener(EVENTO, novo);
  }, []);

  // Popover manual = camada superior do navegador: o aviso aparece ACIMA de modais abertos (um
  // z-index não passa por cima de um <dialog>), então o erro de um formulário nunca fica atrás dele.
  useEffect(() => {
    const el = raiz.current;
    if (!el || typeof el.showPopover !== 'function') return;
    if (lista.length > 0 && !el.matches(':popover-open')) el.showPopover();
    if (lista.length === 0 && el.matches(':popover-open')) el.hidePopover();
  }, [lista.length]);

  return (
    <div
      ref={raiz}
      popover="manual"
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-auto bottom-[calc(76px+env(safe-area-inset-bottom))] z-[70] m-0 flex h-auto w-full flex-col items-center gap-2 overflow-visible border-0 bg-transparent p-0 px-4 lg:right-6 lg:bottom-6 lg:left-auto lg:w-auto lg:items-end"
    >
      {lista.map((t) => {
        const Icone = ICONE[t.tom];
        return (
          <div
            key={t.id}
            role={t.tom === 'erro' ? 'alert' : undefined}
            className="pointer-events-auto flex w-full max-w-[380px] animate-modal items-start gap-3 rounded-card border border-border bg-raised py-3 pr-2 pl-3.5 text-[13.5px] text-text shadow-raised"
          >
            <Icone size={18} aria-hidden className={cn('mt-px shrink-0', COR[t.tom])} />
            <p className="min-w-0 flex-1 leading-snug font-medium">{t.texto}</p>
            <button
              type="button"
              aria-label="Fechar aviso"
              onClick={() => setLista((l) => l.filter((x) => x.id !== t.id))}
              className="-mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-[6px] text-muted transition-colors hover:bg-bg hover:text-text pointer-coarse:size-9"
            >
              <X size={14} aria-hidden />
            </button>
          </div>
        );
      })}
    </div>
  );
}
