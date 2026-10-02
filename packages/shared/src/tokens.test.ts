import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from './contrast.js';
import {
  CONTRAST_PAIRS,
  NON_TEXT_CONTRAST_PAIRS,
  SHADOW_TOKENS,
  SHADOWS,
  THEMES,
  type ThemeName,
  renderTokensCss,
} from './tokens.js';

describe('tokens de tema', () => {
  for (const tema of Object.keys(THEMES) as ThemeName[]) {
    describe(`tema ${tema}`, () => {
      for (const [texto, fundo] of CONTRAST_PAIRS) {
        it(`${texto} sobre ${fundo} passa AA (4.5:1)`, () => {
          const razao = contrastRatio(THEMES[tema][texto], THEMES[tema][fundo]);
          expect(razao, `${razao.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
        });
      }
      for (const [cor, fundo] of NON_TEXT_CONTRAST_PAIRS) {
        it(`${cor} contra ${fundo} passa AA para não-texto (3:1)`, () => {
          const razao = contrastRatio(THEMES[tema][cor], THEMES[tema][fundo]);
          expect(razao, `${razao.toFixed(2)}:1`).toBeGreaterThanOrEqual(3);
        });
      }
    });
  }

  it('usa as duas cores do logo Raio Som: azul-marinho (primary) e cinza-azulado (accent)', () => {
    expect(THEMES.light).toMatchObject({ primary: '#041F5A', accent: '#979CB9' });
  });

  it('sombras: claro com o tom da marca (nunca preto puro), escuro mais profundo', () => {
    const opacidadeMax = (v: string) =>
      Math.max(...[...v.matchAll(/\/ ([\d.]+)\)/g)].map((m) => Number(m[1])));
    for (const k of SHADOW_TOKENS) {
      expect(SHADOWS.light[k]).toContain('rgb(4 31 90');
      expect(SHADOWS.light[k]).not.toMatch(/rgb\(0 0 0/);
      expect(opacidadeMax(SHADOWS.dark[k])).toBeGreaterThan(opacidadeMax(SHADOWS.light[k]));
    }
  });

  it('tema claro segue a coleção "Tema" do Figma nos demais tokens', () => {
    expect(THEMES.light).toMatchObject({
      bg: '#F3F5F8',
      surface: '#FFFFFF',
      text: '#111C2D',
      muted: '#5D6B7E',
      border: '#DFE5EC',
      success: '#1E8E4F',
      'success-soft': '#E3F4EA',
      warning: '#A86A12',
      'warning-soft': '#FBF1DE',
      danger: '#C0392B',
      'danger-soft': '#FBE7E5',
      rail: '#0B2240',
    });
  });

  it('tokens.css está sincronizado com tokens.ts (rode `pnpm tokens`)', () => {
    const css = readFileSync(new URL('../tokens.css', import.meta.url), 'utf8');
    expect(css.replace(/\r\n/g, '\n')).toBe(renderTokensCss());
  });
});
