'use client';

import { X } from 'lucide-react';
import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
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
  protegerDescarte = false,
  sujo = false,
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
  /**
   * Formulários: depois que a pessoa mexe em algum campo, fechar por Esc, clique fora ou X pede
   * confirmação antes de jogar fora o que ela digitou.
   */
  protegerDescarte?: boolean;
  /**
   * Com protegerDescarte: o formulário tem mudanças que não passam por um campo de texto (uma foto
   * escolhida, por exemplo). Soma-se ao que o <dialog> percebe dos campos.
   */
  sujo?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const tituloId = useId();
  const mexeu = useRef(false);
  const [perguntando, setPerguntando] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      mexeu.current = false;
      el.showModal();
    }
    if (!open && el.open) el.close();
  }, [open]);

  /** Pedido de fechar vindo de Esc, clique fora ou X (não do botão Cancelar do rodapé). */
  function pedirFechar() {
    if (protegerDescarte && (mexeu.current || sujo)) setPerguntando(true);
    else onClose();
  }

  return (
    <>
      <dialog
        ref={ref}
        aria-labelledby={tituloId}
        onClose={(e) => {
          // O React repassa o "close" de um <dialog> aninhado (ex.: enquadrar foto dentro do
          // formulário) para o <dialog> de fora: só vale o evento do próprio elemento.
          if (e.target === e.currentTarget) onClose();
        }}
        onCancel={(e) => {
          if (e.target !== e.currentTarget) return;
          if (!protegerDescarte || !(mexeu.current || sujo)) return;
          e.preventDefault();
          setPerguntando(true);
        }}
        onInput={() => {
          mexeu.current = true;
        }}
        onClick={(e) => {
          if (e.target === ref.current) pedirFechar();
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
              onClick={pedirFechar}
              aria-label="Fechar"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-bg text-muted hover:text-text pointer-coarse:size-11"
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
      {protegerDescarte ? (
        <ConfirmDialog
          open={perguntando}
          onClose={() => setPerguntando(false)}
          onConfirm={onClose}
          titulo="Descartar o que você preencheu?"
          descricao="Se fechar agora, o que você digitou será perdido."
          confirmar="Descartar"
        />
      ) : null}
    </>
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
