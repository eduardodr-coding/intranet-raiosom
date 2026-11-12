import { createElement, type CSSProperties, type ReactNode } from 'react';
import { type NodoRico } from '@/lib/texto-rico';
import { Linkify } from './linkify';

/**
 * Classes do texto formatado (listas, títulos e parágrafos). Valem para o que é mostrado no mural
 * e para o que se digita no editor, para os dois ficarem iguais.
 */
export const CLASSES_RICO =
  '[&_p]:min-h-[1.2em] [&_p+p]:mt-2 [&_p+ul]:mt-2 [&_p+ol]:mt-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_ul+p]:mt-2 [&_ol+p]:mt-2 [&_h2]:text-[1.35em] [&_h2]:font-bold [&_h2]:leading-snug [&_h3]:text-[1.15em] [&_h3]:font-bold [&_h2+p]:mt-2 [&_p+h2]:mt-3 [&_p+h3]:mt-3 [&_strong]:font-bold [&_em]:italic [&_u]:underline [&_s]:line-through break-words';

function estiloDe(n: Extract<NodoRico, { t: 'el' }>): CSSProperties | undefined {
  const css: CSSProperties = {};
  if (n.estilo?.cor) css.color = n.estilo.cor;
  if (n.estilo?.fundo) css.backgroundColor = n.estilo.fundo;
  if (n.estilo?.fonte) css.fontFamily = n.estilo.fonte;
  if (n.estilo?.px) css.fontSize = `${n.estilo.px}px`;
  if (n.alinhar) css.textAlign = n.alinhar;
  return Object.keys(css).length ? css : undefined;
}

/** Desenha a árvore já limpa por `lerRico`. Nada de innerHTML: cada elemento é criado pelo React. */
export function nodosParaReact(nodos: NodoRico[]): ReactNode[] {
  return nodos.map((n, i) => {
    if (n.t === 'txt') return <Linkify key={i} texto={n.v} />;
    if (n.t === 'br') return <br key={i} />;
    const estilo = estiloDe(n);
    return createElement(
      n.tag,
      { key: i, ...(estilo ? { style: estilo } : {}) },
      ...nodosParaReact(n.filhos),
    );
  });
}
