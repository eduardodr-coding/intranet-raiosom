import { describe, expect, it } from 'vitest';
import { makeCreatePostSchema } from './schemas/posts.js';
import { ehTextoRico, escaparHtml, paraTextoRico, textoDoRico } from './texto-rico.js';

describe('texto rico', () => {
  it('reconhece o HTML formatado e o texto puro antigo', () => {
    expect(ehTextoRico('<p>oi</p>')).toBe(true);
    expect(ehTextoRico('<ul><li>a</li></ul>')).toBe(true);
    expect(ehTextoRico('Reunião às 14h')).toBe(false);
    expect(ehTextoRico('a < b e c > d')).toBe(false);
  });

  it('texto puro vira um parágrafo por linha, com o HTML escapado', () => {
    expect(paraTextoRico('a\n\n<b>b</b>')).toBe('<p>a</p><p><br></p><p>&lt;b&gt;b&lt;/b&gt;</p>');
    expect(escaparHtml('"&"')).toBe('&quot;&amp;&quot;');
  });

  it('textoDoRico devolve só o que se lê', () => {
    expect(textoDoRico('<p><strong>Oi</strong> &amp; tchau</p><ul><li>um</li><li>dois</li></ul>')).toBe(
      'Oi & tchau\num\ndois',
    );
    expect(textoDoRico('Texto <puro>')).toBe('Texto <puro>');
  });

  it('o limite de caracteres vale para o texto visível, não para as tags', () => {
    const schema = makeCreatePostSchema(6);
    const base = {
      categoria: 'COMUNICADO',
      expiresAt: new Date(Date.now() + 86_400_000 * 7),
    };
    const rico = (n: number) => `<p><span style="color:#b91c1c">${'a'.repeat(n)}</span></p>`;
    expect(schema.safeParse({ ...base, conteudo: rico(4990) }).success).toBe(true);
    expect(schema.safeParse({ ...base, conteudo: rico(5001) }).success).toBe(false);
    expect(schema.safeParse({ ...base, conteudo: '<p><br></p>' }).success).toBe(false);
  });
});

describe('visto por último', async () => {
  const { formatVistoPorUltimo } = await import('./format.js');
  const agora = new Date('2026-11-16T18:00:00-03:00');
  it('hoje, ontem e outra data', () => {
    expect(formatVistoPorUltimo('2026-11-16T14:33:00-03:00', agora)).toBe('visto por último hoje às 14:33');
    expect(formatVistoPorUltimo('2026-11-15T09:10:00-03:00', agora)).toBe('visto por último ontem às 09:10');
    expect(formatVistoPorUltimo('2026-11-12T17:45:00-03:00', agora)).toBe('visto por último em 12/11 às 17:45');
  });
});
