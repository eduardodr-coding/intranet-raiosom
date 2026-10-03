import { describe, expect, it } from 'vitest';
import { indicePrimeiraNaoLida, posicoesDasMensagens } from './chat.js';

const m = (autor: string, iso: string) => ({ autor: { id: autor, nome: autor }, createdAt: iso });

describe('posições das mensagens do chat', () => {
  it('agrupa o mesmo autor em até 5 min e quebra por autor, tempo e dia', () => {
    const lista = [
      m('ana', '2026-09-29T12:00:00Z'), // 0: novo dia
      m('ana', '2026-09-29T12:04:59Z'), // 1: agrupa (4:59)
      m('ana', '2026-09-29T12:10:30Z'), // 2: passou de 5 min
      m('bia', '2026-09-29T12:11:00Z'), // 3: outro autor
      m('bia', '2026-09-30T12:11:30Z'), // 4: outro dia (mesmo autor)
    ];
    expect(posicoesDasMensagens(lista)).toEqual([
      { novoDia: true, agrupada: false, fimDoGrupo: false },
      { novoDia: false, agrupada: true, fimDoGrupo: true },
      { novoDia: false, agrupada: false, fimDoGrupo: true },
      { novoDia: false, agrupada: false, fimDoGrupo: true },
      { novoDia: true, agrupada: false, fimDoGrupo: true },
    ]);
  });

  it('separa o dia pelo fuso de Brasília, não pelo UTC', () => {
    // 23h30 de 28/09 e 00h10 de 29/09 em Brasília: dias diferentes, mesmo dia em UTC.
    const lista = [m('ana', '2026-09-29T02:30:00Z'), m('ana', '2026-09-29T03:10:00Z')];
    expect(posicoesDasMensagens(lista)[1]).toMatchObject({ novoDia: true, agrupada: false });
  });
});

describe('primeira não lida', () => {
  const lista = [
    m('eu', '2026-09-29T12:00:00Z'),
    m('ana', '2026-09-29T12:01:00Z'),
    m('eu', '2026-09-29T12:02:00Z'),
    m('ana', '2026-09-29T12:03:00Z'),
    m('ana', '2026-09-29T12:04:00Z'),
  ];

  it('conta só mensagens dos outros, de trás para frente', () => {
    expect(indicePrimeiraNaoLida(lista, 2, 'eu')).toBe(3);
    expect(indicePrimeiraNaoLida(lista, 3, 'eu')).toBe(1);
  });

  it('sem não lidas: -1', () => {
    expect(indicePrimeiraNaoLida(lista, 0, 'eu')).toBe(-1);
  });
});
