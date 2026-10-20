import { describe, expect, it } from 'vitest';
import { caminhoInterno } from './caminho.js';

const BARRA_INVERTIDA = String.fromCharCode(92);

describe('caminhoInterno', () => {
  it('aceita rotas internas, com query e hash', () => {
    expect(caminhoInterno('/')).toBe('/');
    expect(caminhoInterno('/ramais')).toBe('/ramais');
    expect(caminhoInterno('/busca?q=4001&x=1')).toBe('/busca?q=4001&x=1');
    expect(caminhoInterno('/chat/abc#fim')).toBe('/chat/abc#fim');
  });

  it.each([
    '//evil.com',
    `/${BARRA_INVERTIDA}evil.com`,
    '/%5Cevil.com',
    '/%5cevil.com',
    '/%2F/evil.com',
    '/\t/evil.com',
    '/\n/evil.com',
    'https://evil.com',
    'javascript:alert(1)',
    'ramais',
    '',
    '/%',
  ])('recusa %j', (v) => {
    expect(caminhoInterno(v)).toBeNull();
  });

  it('recusa o que não é texto', () => {
    expect(caminhoInterno(undefined)).toBeNull();
    expect(caminhoInterno(['/a'])).toBeNull();
    expect(caminhoInterno(null)).toBeNull();
  });
});
