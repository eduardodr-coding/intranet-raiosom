import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from './contrast.js';
import {
  CONTRAST_PAIRS,
  NON_TEXT_CONTRAST_PAIRS,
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

  it('mantém o azul-marinho do logo Raio Som como primary', () => {
    expect(THEMES.light.primary).toBe('#041F5A');
  });

  it('tema claro segue a coleção "Tema" do Figma (exceto primary e derivados)', () => {
    expect(THEMES.light).toMatchObject({
      accent: '#12A5A0',
      'accent-soft': '#E2F5F4',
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
