import { describe, expect, it } from 'vitest';
import { agruparRamaisPorLocal, ramalCasaBusca } from './ramais.js';

const r = (
  numero: string,
  descricao: string,
  extra: Partial<{ setor: string; local: string }> = {},
) => ({
  numero,
  descricao,
  setor: extra.setor ?? null,
  local: extra.local ?? null,
});

describe('busca de ramais', () => {
  it('"4001" acha "0+4001" pelos dígitos', () => {
    expect(ramalCasaBusca(r('0+4001', 'Agendamento - Guichê 8'), '4001')).toBe(true);
    expect(ramalCasaBusca(r('0+4001', 'Agendamento - Guichê 8'), '0+4001')).toBe(true);
    expect(ramalCasaBusca(r('0+4010', 'Agendamento - Guichê 7'), '4001')).toBe(false);
  });

  it('acha nomes com ou sem acento e sem diferenciar maiúsculas', () => {
    expect(ramalCasaBusca(r('109', 'Compras (Rozângela)'), 'rozangela')).toBe(true);
    expect(ramalCasaBusca(r('119', 'Faturamento (Danúbia)'), 'DANUBIA')).toBe(true);
    expect(ramalCasaBusca(r('119', 'Faturamento (Danúbia)'), 'danúbia')).toBe(true);
    expect(ramalCasaBusca(r('114', 'Faturamento (Isadora)'), 'rozangela')).toBe(false);
  });

  it('também procura no setor e no local', () => {
    expect(
      ramalCasaBusca(
        r('131', 'Suporte TI - Eduardo', { setor: 'Tecnologia da Informação' }),
        'tecnologia',
      ),
    ).toBe(true);
    expect(ramalCasaBusca(r('125', 'Admin (Luciano)', { local: 'Prédio ADM' }), 'predio')).toBe(
      true,
    );
  });

  it('termo vazio não filtra', () => {
    expect(ramalCasaBusca(r('150', 'Subsolo'), '  ')).toBe(true);
  });
});

describe('agrupamento por local', () => {
  it('segue a ordem da planilha e separa as unidades', () => {
    const lista = [
      { id: 'c', unidade: 'GRAVATAI', local: '2º andar', ordem: 3 },
      { id: 'a', unidade: 'GRAVATAI', local: 'Térreo', ordem: 1 },
      { id: 'd', unidade: 'CACHOEIRINHA', local: 'Cachoeirinha', ordem: 4 },
      { id: 'b', unidade: 'GRAVATAI', local: 'Térreo', ordem: 2 },
    ] as const;
    const grupos = agruparRamaisPorLocal(lista);
    expect(grupos.map((g) => g.local)).toEqual(['Térreo', '2º andar', 'Cachoeirinha']);
    expect(grupos[0]!.ramais.map((x) => x.id)).toEqual(['a', 'b']);
  });
});
