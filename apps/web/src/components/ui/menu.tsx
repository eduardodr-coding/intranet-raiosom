'use client';

import { Ellipsis, type LucideIcon } from 'lucide-react';
import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { cn } from '@/lib/cn';

export interface ItemMenu {
  label: string;
  Icone: LucideIcon;
  onSelect: () => void;
  /** Ação destrutiva (Excluir, Desligar): texto em danger-ink, sempre por último. */
  perigo?: boolean;
  /** Não devolve o foco ao gatilho (quando a ação abre um diálogo). */
  semFoco?: boolean;
}

const item =
  'flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[13.5px] font-medium text-text outline-none hover:bg-bg focus-visible:bg-bg';

/**
 * Menu "…" de ações (linha de tabela, publicação). Setas navegam, Esc fecha e devolve o foco;
 * Tab sai do menu.
 */
export function MenuAcoes({
  rotulo,
  itens,
  className,
}: {
  /** Nome acessível do gatilho, ex.: "Mais ações para Ana Souza". */
  rotulo: string;
  itens: ItemMenu[];
  className?: string;
}) {
  const [aberto, setAberto] = useState(false);
  const [paraCima, setParaCima] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const gatilho = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!aberto) return;
    caixa.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const fora = (e: MouseEvent) => {
      if (!caixa.current?.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener('mousedown', fora);
    return () => document.removeEventListener('mousedown', fora);
  }, [aberto]);

  function teclas(e: KeyboardEvent<HTMLDivElement>) {
    const lista = [...(caixa.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const i = lista.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Escape' && aberto) {
      e.preventDefault();
      setAberto(false);
      gatilho.current?.focus();
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && aberto) {
      e.preventDefault();
      const prox = (i + (e.key === 'ArrowDown' ? 1 : -1) + lista.length) % lista.length;
      lista[prox]?.focus();
    } else if (e.key === 'Tab') {
      setAberto(false);
    }
  }

  return (
    <div ref={caixa} className={cn('relative inline-flex', className)} onKeyDown={teclas}>
      <button
        ref={gatilho}
        type="button"
        aria-label={rotulo}
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-controls={menuId}
        onClick={() => {
          // Abre para cima quando não cabe embaixo (última linha da tabela, fim da página).
          const r = gatilho.current?.getBoundingClientRect();
          setParaCima(!!r && window.innerHeight - r.bottom < 56 + itens.length * 40);
          setAberto((v) => !v);
        }}
        className={cn(
          'inline-flex size-8 items-center justify-center rounded-control text-muted transition-colors hover:bg-bg hover:text-text',
          aberto && 'bg-bg text-text',
        )}
      >
        <Ellipsis size={18} aria-hidden />
      </button>
      {aberto ? (
        <div
          id={menuId}
          role="menu"
          aria-label={rotulo}
          className={cn(
            'absolute right-0 z-30 w-52 animate-modal rounded-card border border-border bg-raised p-1.5 text-left shadow-raised',
            paraCima ? 'bottom-full mb-1 origin-bottom-right' : 'top-full mt-1 origin-top-right',
          )}
        >
          {itens.map((it, n) => (
            <div key={it.label}>
              {it.perigo && n > 0 ? <div className="my-1 border-t border-border" /> : null}
              <button
                type="button"
                role="menuitem"
                className={cn(item, it.perigo && 'text-danger-ink')}
                onClick={() => {
                  setAberto(false);
                  if (!it.semFoco) gatilho.current?.focus();
                  it.onSelect();
                }}
              >
                <it.Icone size={16} aria-hidden className={it.perigo ? undefined : 'text-muted'} />
                {it.label}
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
