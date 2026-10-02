'use client';

import { Ellipsis, Link2, Pencil, Trash2 } from 'lucide-react';
import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { ConfirmDialog } from '@/components/ui/dialog';
import { cn } from '@/lib/cn';
import { copiarLinkDoPost } from './post-link';

const item =
  'flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[13.5px] font-medium text-text outline-none hover:bg-bg focus-visible:bg-bg';

/**
 * Menu "…" do post: Copiar link e, conforme a permissão, Editar e Excluir. Esconder o item é
 * só UX; a API repete a checagem. A gravação de edição e exclusão entra na Fase 4.
 */
export function PostMenu({
  postId,
  podeEditar,
  podeExcluir,
}: {
  postId: string;
  podeEditar: boolean;
  podeExcluir: boolean;
}) {
  const [aberto, setAberto] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const gatilho = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const fechar = (devolverFoco = true) => {
    setAberto(false);
    if (devolverFoco) gatilho.current?.focus();
  };

  useEffect(() => {
    if (!aberto) return;
    caixa.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const fora = (e: MouseEvent) => {
      if (!caixa.current?.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener('mousedown', fora);
    return () => document.removeEventListener('mousedown', fora);
  }, [aberto]);

  useEffect(() => {
    if (!aviso) return;
    const t = window.setTimeout(() => setAviso(null), 3000);
    return () => window.clearTimeout(t);
  }, [aviso]);

  function teclas(e: KeyboardEvent<HTMLDivElement>) {
    const itens = [...(caixa.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const i = itens.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      fechar();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const prox = (i + (e.key === 'ArrowDown' ? 1 : -1) + itens.length) % itens.length;
      itens[prox]?.focus();
    } else if (e.key === 'Tab') {
      setAberto(false);
    }
  }

  return (
    <div ref={caixa} className="relative" onKeyDown={teclas}>
      <button
        ref={gatilho}
        type="button"
        aria-label="Mais opções da publicação"
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-controls={menuId}
        onClick={() => setAberto((v) => !v)}
        className="inline-flex size-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-bg hover:text-text"
      >
        <Ellipsis size={18} aria-hidden />
      </button>

      {aberto ? (
        <div
          id={menuId}
          role="menu"
          aria-label="Opções da publicação"
          className="absolute top-full right-0 z-30 mt-1 w-52 origin-top-right animate-modal rounded-card border border-border bg-raised p-1.5 shadow-raised"
        >
          <button
            type="button"
            role="menuitem"
            className={item}
            onClick={async () => {
              fechar();
              setAviso((await copiarLinkDoPost(postId)) ? 'Link copiado' : 'Não deu para copiar');
            }}
          >
            <Link2 size={16} aria-hidden className="text-muted" /> Copiar link
          </button>
          {podeEditar ? (
            <button
              type="button"
              role="menuitem"
              className={item}
              onClick={() => {
                fechar();
                setAviso('A edição é gravada a partir da Fase 4 (API de publicações).');
              }}
            >
              <Pencil size={16} aria-hidden className="text-muted" /> Editar
            </button>
          ) : null}
          {podeExcluir ? (
            <button
              type="button"
              role="menuitem"
              className={cn(item, 'text-danger-ink')}
              onClick={() => {
                fechar(false);
                setConfirmar(true);
              }}
            >
              <Trash2 size={16} aria-hidden /> Excluir
            </button>
          ) : null}
        </div>
      ) : null}

      <p
        role="status"
        className={cn(
          'pointer-events-none absolute top-full right-0 z-30 mt-1 w-max max-w-64 rounded-control bg-text px-2.5 py-1.5 text-[12px] font-medium text-bg shadow-raised transition-opacity duration-200',
          aviso ? 'opacity-100' : 'opacity-0',
        )}
      >
        {aviso}
      </p>

      <ConfirmDialog
        open={confirmar}
        onClose={() => {
          setConfirmar(false);
          gatilho.current?.focus();
        }}
        onConfirm={() => setAviso('Exclusão validada. A gravação entra na Fase 4.')}
        titulo="Excluir publicação?"
        descricao="Ela sai do mural para todos. A API registra quem excluiu na auditoria."
      />
    </div>
  );
}
