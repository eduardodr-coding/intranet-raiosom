import { describe, expect, it } from 'vitest';
import {
  arrastar,
  comZoom,
  enquadramentoInicial,
  ladoDoRecorte,
  limitar,
  recorte,
  ZOOM_MAX,
} from './enquadramento.js';

const L = 1200; // foto deitada 1200 x 800
const A = 800;

describe('enquadramento de foto', () => {
  it('começa com o maior quadrado possível, no centro', () => {
    const e = enquadramentoInicial(L, A);
    expect(recorte(e, L, A)).toEqual({ x: 200, y: 0, lado: 800 });
  });

  it('aproximar encolhe o recorte; o zoom nunca passa do limite nem fica abaixo de 1', () => {
    expect(ladoDoRecorte(L, A, 2)).toBe(400);
    expect(ladoDoRecorte(L, A, 99)).toBe(800 / ZOOM_MAX);
    expect(ladoDoRecorte(L, A, 0.2)).toBe(800);
    expect(limitar({ cx: 0, cy: 0, zoom: Number.NaN }, L, A).zoom).toBe(1);
  });

  it('o recorte nunca sai da imagem, por mais que arraste', () => {
    let e = comZoom(enquadramentoInicial(L, A), 2, L, A);
    e = arrastar(e, 100_000, 100_000, 280, L, A); // para a esquerda/cima, muito além
    let r = recorte(e, L, A);
    expect(r.x).toBe(0);
    expect(r.y).toBe(0);
    e = arrastar(e, -100_000, -100_000, 280, L, A);
    r = recorte(e, L, A);
    expect(r.x + r.lado).toBe(L);
    expect(r.y + r.lado).toBe(A);
  });

  it('arrastar para a direita mostra a parte da esquerda da imagem (a imagem anda com o dedo)', () => {
    const antes = comZoom(enquadramentoInicial(L, A), 2, L, A);
    const depois = arrastar(antes, 28, 0, 280, L, A); // 10% do quadro
    expect(depois.cx).toBeLessThan(antes.cx);
    expect(antes.cx - depois.cx).toBeCloseTo(0.1 * 400); // 10% do lado do recorte (400 px)
  });

  it('afastar de volta ao zoom 1 recentraliza o que não cabe', () => {
    let e = comZoom(enquadramentoInicial(L, A), 4, L, A);
    e = arrastar(e, -100_000, 0, 280, L, A);
    e = comZoom(e, 1, L, A);
    const r = recorte(e, L, A);
    expect(r.lado).toBe(800);
    expect(r.x).toBeGreaterThanOrEqual(0);
    expect(r.x + r.lado).toBeLessThanOrEqual(L);
  });

  it('foto em pé também funciona (o lado menor manda)', () => {
    const e = enquadramentoInicial(600, 900);
    expect(recorte(e, 600, 900)).toEqual({ x: 0, y: 150, lado: 600 });
  });
});
