import { Fragment, type ReactNode } from 'react';

const URL_RE = /\bhttps?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/g;

/**
 * Texto puro com URLs convertidas em âncoras seguras. Não interpreta HTML:
 * o React escapa todo o resto. A API também sanitiza na gravação.
 */
export function Linkify({ texto }: { texto: string }): ReactNode {
  const partes: ReactNode[] = [];
  let ultimo = 0;
  for (const m of texto.matchAll(URL_RE)) {
    const inicio = m.index;
    if (inicio > ultimo) partes.push(texto.slice(ultimo, inicio));
    partes.push(
      <a
        key={inicio}
        href={m[0]}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className="font-medium break-all text-primary-ink underline"
      >
        {m[0]}
      </a>,
    );
    ultimo = inicio + m[0].length;
  }
  if (ultimo < texto.length) partes.push(texto.slice(ultimo));
  return <Fragment>{partes}</Fragment>;
}
