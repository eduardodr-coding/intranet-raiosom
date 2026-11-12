import {
  ehTextoRico,
  escaparHtml,
  paraTextoRico,
  RICO_FONTES,
  textoDoRico,
} from '@intranet/shared';

/**
 * Leitura e limpeza do texto formatado das publicações (ver packages/shared/src/texto-rico.ts).
 * Tudo que entra (digitado no editor, colado do Word, vindo do servidor) passa por `lerRico`, que
 * só devolve as tags e os estilos permitidos. Quem mostra o texto usa essa árvore, nunca innerHTML.
 */

export type TagRica = 'p' | 'h2' | 'h3' | 'ul' | 'ol' | 'li' | 'strong' | 'em' | 'u' | 's' | 'span';
export interface EstiloRico {
  cor?: string;
  fundo?: string;
  fonte?: string;
  px?: number;
}
export type Alinhamento = 'center' | 'right' | 'justify';
export type NodoRico =
  | { t: 'txt'; v: string }
  | { t: 'br' }
  | { t: 'el'; tag: TagRica; estilo?: EstiloRico; alinhar?: Alinhamento; filhos: NodoRico[] };

const IGNORAR = new Set([
  'script',
  'style',
  'head',
  'iframe',
  'object',
  'embed',
  'template',
  'noscript',
]);
const BLOCOS = new Set(['p', 'div', 'blockquote', 'pre', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li']);

/** "#abc", "#aabbcc" ou "rgb(1, 2, 3)" -> "#aabbcc"; qualquer outra coisa, nada. */
export function corHex(v: string | null | undefined): string | undefined {
  const s = (v ?? '').trim().toLowerCase();
  let m = /^#([0-9a-f]{3})$/.exec(s);
  if (m) return `#${[...m[1]!].map((c) => c + c).join('')}`;
  m = /^#([0-9a-f]{6})$/.exec(s);
  if (m) return `#${m[1]}`;
  m = /^rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*(?:[,/]\s*([\d.]+)\s*)?\)$/.exec(
    s,
  );
  if (m) {
    if (m[4] !== undefined && parseFloat(m[4]) === 0) return undefined; // transparente
    const h = [m[1], m[2], m[3]].map((n) => Math.min(255, Number(n)).toString(16).padStart(2, '0'));
    return `#${h.join('')}`;
  }
  return undefined;
}

const PALAVRA_PARA_PX: Record<string, number | null> = {
  'xx-small': 13,
  'x-small': 13,
  small: 13,
  medium: null,
  large: 18,
  'x-large': 24,
  'xx-large': 32,
  'xxx-large': 32,
};

/** Tamanho vindo do navegador (palavra, px ou pt) -> um dos tamanhos oferecidos (ou nenhum). */
function pxPermitido(v: string): number | undefined {
  const s = v.trim().toLowerCase();
  if (s in PALAVRA_PARA_PX) return PALAVRA_PARA_PX[s] ?? undefined;
  const m = /^([\d.]+)(px|pt)$/.exec(s);
  if (!m) return undefined;
  const px = m[2] === 'pt' ? parseFloat(m[1]!) * (96 / 72) : parseFloat(m[1]!);
  if (px <= 14.5) return 13;
  if (px < 17.5) return undefined;
  if (px < 21.5) return 18;
  if (px < 27.5) return 24;
  return 32;
}

function fonteCss(v: string): string | undefined {
  const primeira = v.split(',')[0]?.replace(/["']/g, '').trim().toLowerCase();
  if (!primeira) return undefined;
  return RICO_FONTES.find((f) => f.css.split(',')[0]!.toLowerCase() === primeira)?.css;
}

const FONT_SIZE_ATTR: Record<string, string> = {
  '1': 'x-small',
  '2': 'small',
  '3': 'medium',
  '4': 'large',
  '5': 'x-large',
  '6': 'xx-large',
  '7': 'xxx-large',
};

function estiloDoElemento(e: Element) {
  const st = (e as HTMLElement).style;
  const estilo: EstiloRico = {};
  const cor = corHex(st?.color || e.getAttribute('color'));
  if (cor) estilo.cor = cor;
  const fundo = corHex(st?.backgroundColor);
  if (fundo) estilo.fundo = fundo;
  const fonte = fonteCss(st?.fontFamily || e.getAttribute('face') || '');
  if (fonte) estilo.fonte = fonte;
  const tam = st?.fontSize || FONT_SIZE_ATTR[e.getAttribute('size') ?? ''] || '';
  const px = tam ? pxPermitido(tam) : undefined;
  if (px) estilo.px = px;
  const deco = `${st?.textDecoration ?? ''} ${st?.textDecorationLine ?? ''}`;
  return {
    estilo,
    negrito: st?.fontWeight === 'bold' || Number(st?.fontWeight) >= 600,
    italico: st?.fontStyle === 'italic',
    sublinhado: deco.includes('underline'),
    riscado: deco.includes('line-through'),
  };
}

function alinhamentoDe(e: Element): Alinhamento | undefined {
  const a = ((e as HTMLElement).style?.textAlign || e.getAttribute('align') || '').toLowerCase();
  return a === 'center' || a === 'right' || a === 'justify' ? a : undefined;
}

function no(
  tag: TagRica,
  filhos: NodoRico[],
  extra: { estilo?: EstiloRico; alinhar?: Alinhamento } = {},
): NodoRico {
  return { t: 'el', tag, filhos, ...extra };
}

function inline(n: Node): NodoRico[] {
  if (n.nodeType === 3) {
    const v = (n.textContent ?? '').replace(new RegExp(String.fromCharCode(160), 'g'), ' ');
    return v ? [{ t: 'txt', v }] : [];
  }
  if (n.nodeType !== 1) return [];
  const e = n as Element;
  const tag = e.tagName.toLowerCase();
  if (IGNORAR.has(tag)) return [];
  if (tag === 'br') return [{ t: 'br' }];
  let filhos = [...e.childNodes].flatMap(inline);
  if (filhos.length === 0) return [];
  const envolver = (t: TagRica) => {
    filhos = [no(t, filhos)];
  };
  if (tag === 'b' || tag === 'strong') envolver('strong');
  if (tag === 'i' || tag === 'em') envolver('em');
  if (tag === 'u') envolver('u');
  if (tag === 's' || tag === 'strike' || tag === 'del') envolver('s');
  const x = estiloDoElemento(e);
  if (x.negrito && tag !== 'b' && tag !== 'strong') envolver('strong');
  if (x.italico && tag !== 'i' && tag !== 'em') envolver('em');
  if (x.sublinhado && tag !== 'u') envolver('u');
  if (x.riscado && !['s', 'strike', 'del'].includes(tag)) envolver('s');
  if (Object.keys(x.estilo).length) filhos = [no('span', filhos, { estilo: x.estilo })];
  return filhos;
}

function blocos(nodes: Iterable<Node>): NodoRico[] {
  const saida: NodoRico[] = [];
  let corrida: NodoRico[] = [];
  const fechar = () => {
    if (corrida.length) saida.push(no('p', corrida));
    corrida = [];
  };
  for (const n of nodes) {
    if (n.nodeType !== 1) {
      corrida.push(...inline(n));
      continue;
    }
    const e = n as Element;
    const tag = e.tagName.toLowerCase();
    if (IGNORAR.has(tag)) continue;
    if (tag === 'ul' || tag === 'ol') {
      fechar();
      const itens = [...e.children]
        .filter((c) => c.tagName.toLowerCase() === 'li')
        .map((li) => {
          const dentro = blocos(li.childNodes);
          const alinhar = alinhamentoDe(li);
          // O item guarda texto corrido; listas dentro de listas ficam como estão.
          const filhos = dentro.flatMap((b, i): NodoRico[] =>
            b.t === 'el' && b.tag === 'p'
              ? [...(i > 0 ? [{ t: 'br' } as NodoRico] : []), ...b.filhos]
              : [b],
          );
          return no('li', filhos, alinhar ? { alinhar } : {});
        });
      if (itens.length) saida.push(no(tag, itens));
    } else if (BLOCOS.has(tag)) {
      fechar();
      const alinhar = alinhamentoDe(e);
      const tagSaida: TagRica =
        tag === 'h1' || tag === 'h2' ? 'h2' : /^h[3-6]$/.test(tag) ? 'h3' : 'p';
      const dentro = blocos(e.childNodes);
      const extra = alinhar ? { alinhar } : {};
      if (tagSaida !== 'p') {
        saida.push(
          no(
            tagSaida,
            dentro.flatMap((b) => (b.t === 'el' && b.tag === 'p' ? b.filhos : [b])),
            extra,
          ),
        );
      } else if (dentro.length === 0) {
        // <p></p> sem nada dentro (sobra do navegador ao redor de listas) não é uma linha em branco.
        if (e.childNodes.length > 0) saida.push(no('p', [{ t: 'br' }], extra));
      } else {
        for (const b of dentro) {
          if (alinhar && b.t === 'el' && b.tag === 'p' && !b.alinhar) b.alinhar = alinhar;
          saida.push(b);
        }
      }
    } else {
      corrida.push(...inline(e));
    }
  }
  fechar();
  return saida;
}

const linhaVazia = (b: NodoRico) =>
  b.t === 'el' &&
  b.tag === 'p' &&
  b.filhos.every((f) => f.t === 'br' || (f.t === 'txt' && f.v.trim() === ''));

/** HTML qualquer (digitado, colado do Word...) -> árvore limpa, sem linhas vazias nas pontas. */
export function lerRico(origem: string): NodoRico[] {
  let arvore: NodoRico[];
  if (typeof DOMParser === 'undefined') {
    arvore = textoDoRico(origem)
      .split('\n')
      .map((l) => no('p', l ? [{ t: 'txt', v: l }] : [{ t: 'br' }]));
  } else {
    const doc = new DOMParser().parseFromString(`<body>${origem}</body>`, 'text/html');
    arvore = blocos(doc.body.childNodes);
  }
  while (arvore.length && linhaVazia(arvore[0]!)) arvore.shift();
  while (arvore.length && linhaVazia(arvore[arvore.length - 1]!)) arvore.pop();
  return arvore;
}

function estiloCss(e: EstiloRico): string {
  const partes: string[] = [];
  if (e.cor) partes.push(`color:${e.cor}`);
  if (e.fundo) partes.push(`background-color:${e.fundo}`);
  if (e.fonte) partes.push(`font-family:${e.fonte}`);
  if (e.px) partes.push(`font-size:${e.px}px`);
  return partes.join(';');
}

function serializar(n: NodoRico): string {
  if (n.t === 'txt') return escaparHtml(n.v);
  if (n.t === 'br') return '<br>';
  const dentro = n.filhos.map(serializar).join('');
  let attr = '';
  if (n.tag === 'span') {
    const css = n.estilo ? estiloCss(n.estilo) : '';
    if (css) attr = ` style="${css}"`;
  } else if (n.alinhar) {
    attr = ` style="text-align:${n.alinhar}"`;
  }
  return `<${n.tag}${attr}>${dentro}</${n.tag}>`;
}

/** O que está guardado numa publicação (HTML formatado ou texto puro antigo) -> HTML formatado. */
export function conteudoParaHtml(conteudo: string): string {
  return ehTextoRico(conteudo) ? conteudo : paraTextoRico(conteudo);
}

/** O HTML canônico que vai para o servidor (e que o editor mostra). Vazio se não há texto. */
export function limparHtml(html: string): string {
  const arvore = lerRico(html);
  const saida = arvore.map(serializar).join('');
  return textoDoRico(saida).length ? saida : '';
}
