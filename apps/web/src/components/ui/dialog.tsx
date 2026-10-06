'use client';

import { X } from 'lucide-react';
import { type ReactNode, useEffect, useId, useRef } from 'react';
import { cn } from '@/lib/cn';
import { Button } from './button';

/**
 * Modal ou drawer lateral sobre o <dialog> nativo: foco preso, Esc fecha e o
 * conteúdo de fundo fica inerte sem biblioteca extra.
 */
export function Dialog({
  open,
  onClose,
  titulo,
  descricao,
  children,
  rodape,
  variante = 'modal',
  largura = 'max-w-[480px]',
}: {
  open: boolean;
  onClose: () => void;
  titulo: string;
  descricao?: ReactNode;
  children?: ReactNode;
  rodape?: ReactNode;
  /** sheet: painel que sobe da base (ações por toque longo no celular). */
  variante?: 'modal' | 'drawer' | 'sheet';
  /** Largura máxima do modal (classe Tailwind). */
  largura?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const tituloId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={tituloId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={cn(
        'bg-raised text-text shadow-raised backdrop:bg-scrim/50',
        variante === 'modal'
          ? cn(
              'm-auto max-h-[calc(100dvh-48px)] w-[calc(100%-32px)] rounded-card border border-border open:animate-modal',
              largura,
            )
          : variante === 'sheet'
            ? 'm-0 mt-auto w-full max-w-none rounded-t-card border-t border-border pb-[env(safe-area-inset-bottom)] open:animate-sheet'
            : 'm-0 ml-auto h-dvh max-h-dvh w-full max-w-[440px] border-l border-border',
      )}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4 lg:px-6">
          <div className="flex flex-col gap-1">
            <h2 id={tituloId} className="font-titulo text-[18px] font-bold">
              {titulo}
            </h2>
            {descricao ? <p className="text-[13px] leading-5 text-muted">{descricao}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-bg text-muted hover:text-text"
          >
            <X size={18} aria-hidden />
          </button>
        </div>
        {children ? (
          <div className="flex-1 overflow-y-auto px-5 py-5 lg:px-6">{children}</div>
        ) : null}
        {rodape ? (
          <div className="flex justify-end gap-2.5 border-t border-border px-5 py-4 lg:px-6">
            {rodape}
          </div>
        ) : null}
      </div>
    </dialog>
  );
}

/** Confirmação de ação destrutiva (excluir, desligar usuário). */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  titulo,
  descricao,
  confirmar = 'Excluir',
  tom = 'danger',
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  titulo: string;
  descricao: ReactNode;
  confirmar?: string;
  /** primary: confirmação que não destrói nada (ex.: Reativar). */
  tom?: 'danger' | 'primary';
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      titulo={titulo}
      descricao={descricao}
      rodape={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant={tom}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmar}
          </Button>
        </>
      }
    />
  );
}
