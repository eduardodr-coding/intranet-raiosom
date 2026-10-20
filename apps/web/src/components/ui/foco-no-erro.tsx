'use client';

import { useEffect, useRef } from 'react';

/**
 * Montado junto com a mensagem de erro de um campo. Quando o erro aparece, leva o foco ao campo,
 * mas só se ele for o PRIMEIRO inválido do formulário: quem aperta Salvar com vários erros cai no
 * primeiro, e o leitor de tela lê o motivo.
 */
export function FocoNoErro() {
  const marca = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const campo =
      marca.current?.parentElement?.querySelector<HTMLElement>('input, select, textarea');
    if (!campo) return;
    const primeiro = (campo as HTMLInputElement).form?.querySelector('[aria-invalid="true"]');
    if (primeiro === campo) campo.focus();
  }, []);
  return <span ref={marca} hidden />;
}
