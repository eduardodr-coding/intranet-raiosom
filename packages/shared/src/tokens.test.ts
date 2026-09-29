import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from './contrast.js';
import { CONTRAST_PAIRS, THEMES, type ThemeName, renderTokensCss } from './tokens.js';

describe('tokens de tema', () => {
  for (const tema of Object.keys(THEMES) as ThemeName[]) {
    describe(`tema ${tema}`, () => {
      for (const [texto, fundo] of CONTRAST_PAIRS) {
        it(`${texto} sobre ${fundo} passa AA (4.5:1)`, () => {
          const razao = contrastRatio(THEMES[tema][texto], THEMES[tema][fundo]);
          expect(razao, `${razao.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
        });
      }
    });
  }

  it('mantém as cores da marca Raio Som (logo)', () => {
    expect(THEMES.light).toMatchObject({ primary: '#041F5A', accent: '#979CB9' });
  });

  it('tokens.css está sincronizado com tokens.ts (rode `pnpm tokens`)', () => {
    const css = readFileSync(new URL('../tokens.css', import.meta.url), 'utf8');
    expect(css.replace(/\r\n/g, '\n')).toBe(renderTokensCss());
  });
});
