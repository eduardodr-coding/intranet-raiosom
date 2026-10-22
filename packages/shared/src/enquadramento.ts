/**
 * Enquadramento de foto (editor de recorte ao subir a foto de perfil ou de médico). Só a conta: o
 * navegador desenha. Uma foto é quadrada no fim; a pessoa escolhe qual parte da imagem aparece.
 *
 * O enquadramento é o ponto da imagem que fica no CENTRO do quadro (cx, cy, em pixels da imagem)
 * e o zoom: 1 mostra o maior quadrado possível (a imagem inteira no lado menor); 4 mostra um
 * quarto desse lado. Aproximar nunca passa de ZOOM_MAX, afastar nunca passa de 1, e a imagem
 * sempre cobre o quadro inteiro (sem bordas vazias).
 */
export interface Enquadramento {
  cx: number;
  cy: number;
  zoom: number;
}

export const ZOOM_MIN = 1;
export const ZOOM_MAX = 4;

/** Lado do recorte, em pixels da imagem, para um zoom. */
export function ladoDoRecorte(largura: number, altura: number, zoom: number): number {
  return Math.min(largura, altura) / Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom));
}

/** Mantém o zoom no intervalo e o recorte inteiro dentro da imagem. */
export function limitar(e: Enquadramento, largura: number, altura: number): Enquadramento {
  const zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Number.isFinite(e.zoom) ? e.zoom : 1));
  const meio = ladoDoRecorte(largura, altura, zoom) / 2;
  const entre = (v: number, tam: number) => Math.min(tam - meio, Math.max(meio, v));
  return { zoom, cx: entre(e.cx, largura), cy: entre(e.cy, altura) };
}

/** Começo: imagem inteira no lado menor, centralizada. */
export function enquadramentoInicial(largura: number, altura: number): Enquadramento {
  return { zoom: ZOOM_MIN, cx: largura / 2, cy: altura / 2 };
}

/** Retângulo da imagem que aparece no quadro (para drawImage). */
export function recorte(
  e: Enquadramento,
  largura: number,
  altura: number,
): { x: number; y: number; lado: number } {
  const l = limitar(e, largura, altura);
  const lado = ladoDoRecorte(largura, altura, l.zoom);
  return { x: l.cx - lado / 2, y: l.cy - lado / 2, lado };
}

/**
 * Arrastar: o dedo anda (dx, dy) pixels na tela, dentro de um quadro de `quadro` pixels; a imagem
 * anda junto com ele, então o ponto central da imagem anda no sentido contrário.
 */
export function arrastar(
  e: Enquadramento,
  dx: number,
  dy: number,
  quadro: number,
  largura: number,
  altura: number,
): Enquadramento {
  const porPixel = ladoDoRecorte(largura, altura, e.zoom) / quadro;
  return limitar({ ...e, cx: e.cx - dx * porPixel, cy: e.cy - dy * porPixel }, largura, altura);
}

/** Muda o zoom mantendo o mesmo ponto no centro do quadro. */
export function comZoom(
  e: Enquadramento,
  zoom: number,
  largura: number,
  altura: number,
): Enquadramento {
  return limitar({ ...e, zoom }, largura, altura);
}
