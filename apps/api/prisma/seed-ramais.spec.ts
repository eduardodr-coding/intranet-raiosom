import { LOCAIS_RAMAIS, RAMAIS_REAIS } from '@intranet/fixtures';
import { describe, expect, it } from 'vitest';
import { SETORES_BASE } from './seed.js';
import { seedRamais } from './seed-ramais.js';

describe('planilha de ramais (dados reais da TI)', () => {
  it('tem 71 ramais: 60 de Gravataí e 11 de Cachoeirinha', () => {
    expect(RAMAIS_REAIS).toHaveLength(71);
    expect(RAMAIS_REAIS.filter((r) => r.unidade === 'GRAVATAI')).toHaveLength(60);
    expect(RAMAIS_REAIS.filter((r) => r.unidade === 'CACHOEIRINHA')).toHaveLength(11);
  });

  it('não repete número dentro da mesma unidade', () => {
    const chaves = RAMAIS_REAIS.map((r) => `${r.unidade}:${r.numero}`);
    expect(new Set(chaves).size).toBe(chaves.length);
  });

  it('todo local pertence aos grupos da página /ramais', () => {
    for (const r of RAMAIS_REAIS) expect(LOCAIS_RAMAIS).toContain(r.local);
  });

  it('mantém a ordem da planilha e o texto sem espaços duplicados', () => {
    expect(RAMAIS_REAIS.map((r) => r.ordem)).toEqual(RAMAIS_REAIS.map((_, i) => i + 1));
    expect(RAMAIS_REAIS[0]).toMatchObject({ numero: '103', descricao: 'Recep Clinica Terreo' });
    expect(RAMAIS_REAIS.at(-1)).toMatchObject({ numero: '210', unidade: 'CACHOEIRINHA' });
    for (const r of RAMAIS_REAIS) expect(r.descricao).not.toMatch(/\s{2,}|^\s|\s$/);
  });

  it('guarda "0+40xx" como texto, igual à planilha', () => {
    expect(RAMAIS_REAIS.find((r) => r.descricao === 'Central Telefônica')?.numero).toBe('0+4000');
  });

  it('só associa setores que já existem no seed de produção', () => {
    const existentes = new Set(SETORES_BASE.map((s) => s.nome));
    for (const r of RAMAIS_REAIS) if (r.setor) expect(existentes).toContain(r.setor);
    const ti = RAMAIS_REAIS.filter((r) => r.numero === '131' || r.numero === '132');
    expect(ti.map((r) => r.setor)).toEqual([
      'Tecnologia da Informação',
      'Tecnologia da Informação',
    ]);
    expect(RAMAIS_REAIS.find((r) => r.numero === '109')?.setor).toBe('Compras');
  });

  it('marca os 7 "Ramais mais usados" pedidos', () => {
    expect(
      RAMAIS_REAIS.filter((r) => r.destaque)
        .map((r) => r.numero)
        .sort(),
    ).toEqual(['0+4000', '103', '126', '131', '132', '154', '159']);
  });
});

/** Tabelas ramais e setores em memória: cobre só o que o seed usa. */
function bancoFalso() {
  const setores = SETORES_BASE.map((s, i) => ({ id: `setor-${i}`, nome: s.nome }));
  const ramais = new Map<string, Record<string, unknown>>();
  let seq = 0;
  const prisma = {
    setor: {
      async findMany(a: { where: { nome: { in: string[] } } }) {
        return setores.filter((s) => a.where.nome.in.includes(s.nome));
      },
    },
    ramal: {
      async count() {
        return ramais.size;
      },
      async upsert(a: {
        where: { numero_unidade: { numero: string; unidade: string } };
        create: Record<string, unknown>;
        update: Record<string, unknown>;
      }) {
        const k = `${a.where.numero_unidade.unidade}:${a.where.numero_unidade.numero}`;
        const atual = ramais.get(k);
        ramais.set(k, atual ? { ...atual, ...a.update } : { id: `r${seq++}`, ...a.create });
      },
    },
  };
  return { prisma: prisma as never, ramais };
}

describe('seed:ramais', () => {
  it('banco vazio: importa os 71', async () => {
    const { prisma, ramais } = bancoFalso();
    const r = await seedRamais(prisma);
    expect(r).toMatchObject({ planilha: 71, criados: 71, atualizados: 0, setoresAusentes: [] });
    expect(ramais.size).toBe(71);
    const ti = SETORES_BASE.findIndex((x) => x.nome === 'Tecnologia da Informação');
    expect(ramais.get('GRAVATAI:131')).toMatchObject({ setorId: `setor-${ti}`, local: '3º andar' });
  });

  it('rodar duas vezes não duplica nem muda nada', async () => {
    const { prisma, ramais } = bancoFalso();
    await seedRamais(prisma);
    const antes = structuredClone([...ramais.entries()]);
    const r = await seedRamais(prisma);
    expect(r).toMatchObject({ criados: 0, atualizados: 71 });
    expect([...ramais.entries()]).toEqual(antes);
  });

  it('não apaga ramais de outros meios nem desfaz destaque ajustado no painel', async () => {
    const { prisma, ramais } = bancoFalso();
    ramais.set('GRAVATAI:999', { id: 'manual', numero: '999', descricao: 'Cadastrado no painel' });
    await seedRamais(prisma);
    ramais.set('GRAVATAI:103', { ...ramais.get('GRAVATAI:103')!, destaque: false });
    await seedRamais(prisma);
    expect(ramais.get('GRAVATAI:999')).toMatchObject({ id: 'manual' });
    expect(ramais.get('GRAVATAI:103')).toMatchObject({ destaque: false });
    expect(ramais.size).toBe(72);
  });
});
