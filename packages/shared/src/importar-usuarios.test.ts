import { describe, expect, it } from 'vitest';
import { linhasDeMatriz, lerCsv, planejarImportacao, usuarioDoNome } from './importar-usuarios.js';

const ctx = (extra: Partial<Parameters<typeof planejarImportacao>[1]> = {}) => ({
  usernamesExistentes: new Set<string>(),
  setores: ['Recursos Humanos', 'Tecnologia da Informação'],
  criarSetores: false,
  ...extra,
});

describe('usuarioDoNome', () => {
  it('primeiro.ultimo, sem acento nem preposição', () => {
    expect(usuarioDoNome('Maria da Conceição Souza')).toBe('maria.souza');
    expect(usuarioDoNome('João')).toBe('joao');
    expect(usuarioDoNome('  José   de Oliveira Filho ')).toBe('jose.filho');
    expect(usuarioDoNome('!!!')).toBe('');
  });
});

describe('lerCsv', () => {
  it('aceita ; ou , e BOM, e acha as colunas por apelido', () => {
    const csv =
      '﻿Nome;Usuário;Perfil;Setor;Cargo;E-mail\r\nAna Lima;ana.l;Supervisor;Recursos Humanos;RH;a@x.com\r\n';
    expect(lerCsv(csv)).toEqual([
      {
        nome: 'Ana Lima',
        usuario: 'ana.l',
        perfil: 'Supervisor',
        setor: 'Recursos Humanos',
        cargo: 'RH',
        email: 'a@x.com',
      },
    ]);
    expect(lerCsv('nome,login\nBeto Souza,beto')[0]).toEqual({
      nome: 'Beto Souza',
      usuario: 'beto',
    });
  });

  it('respeita aspas com separador dentro', () => {
    expect(lerCsv('nome;cargo\n"Silva; Carlos";"Gerente ""Geral"""')[0]).toEqual({
      nome: 'Silva; Carlos',
      cargo: 'Gerente "Geral"',
    });
  });
});

describe('linhasDeMatriz (Excel)', () => {
  it('ignora linhas vazias, converte números e datas em texto', () => {
    const linhas = linhasDeMatriz([
      [null, null],
      ['Nome', 'Usuário', 'Cargo'],
      ['Ana Lima', 'ana', 12345],
      [null, null, null],
      ['Beto', null, new Date('2026-01-02T00:00:00Z')],
    ]);
    expect(linhas).toEqual([
      { nome: 'Ana Lima', usuario: 'ana', cargo: '12345' },
      { nome: 'Beto', usuario: '', cargo: '2026-01-02' },
    ]);
  });

  it('planilha vazia não devolve nada', () => {
    expect(linhasDeMatriz([])).toEqual([]);
    expect(linhasDeMatriz([[null, null]])).toEqual([]);
  });
});

describe('planejarImportacao', () => {
  it('cria, pula quem já existe e resolve nomes repetidos', () => {
    const plano = planejarImportacao(
      [{ nome: 'Maria Souza' }, { nome: 'Maria Souza' }, { nome: 'Ana Lima', usuario: 'ana.lima' }],
      ctx({ usernamesExistentes: new Set(['ana.lima']) }),
    );
    expect(plano.criar.map((c) => c.username)).toEqual(['maria.souza', 'maria.souza2']);
    expect(plano.pulados).toHaveLength(1);
    expect(plano.problemas).toEqual([]);
  });

  it('aponta perfil desconhecido, linha sem nome e setor inexistente', () => {
    const plano = planejarImportacao(
      [
        { nome: '', usuario: 'sem.nome' },
        { nome: 'Fulano', perfil: 'chefe' },
        { nome: 'Beltrano', setor: 'Marte' },
      ],
      ctx(),
    );
    expect(plano.criar).toEqual([]);
    expect(plano.problemas.map((p) => [p.linha, p.mensagem.split(' ')[0]])).toEqual([
      [2, 'sem'],
      [3, 'perfil'],
      [4, 'o'],
    ]);
  });

  it('com criarSetores, o setor novo entra na lista de criação', () => {
    const plano = planejarImportacao(
      [{ nome: 'Beltrano Dias', setor: 'Recepção' }],
      ctx({ criarSetores: true }),
    );
    expect(plano.problemas).toEqual([]);
    expect(plano.setoresNovos).toEqual(['Recepção']);
    expect(plano.criar[0]?.setor).toBe('Recepção');
  });

  it('compara setor sem acento nem maiúscula', () => {
    const plano = planejarImportacao([{ nome: 'Carlos Dias', setor: 'recursos humanos' }], ctx());
    expect(plano.problemas).toEqual([]);
  });

  it('perfil padrão é funcionário e aceita sinônimos', () => {
    const plano = planejarImportacao(
      [
        { nome: 'A Um' },
        { nome: 'B Dois', perfil: 'Supervisor' },
        { nome: 'C Tres', perfil: 'Administrador' },
      ],
      ctx(),
    );
    expect(plano.criar.map((c) => c.role)).toEqual(['FUNCIONARIO', 'SUPERIOR', 'ADMIN']);
  });
});

describe('planilha do RH (colunas NOME SETOR / NOME CARGO / NOME FUNCIONÁRIO / USUARIO / SENHA)', () => {
  const linhas = linhasDeMatriz([
    ['NOME SETOR', 'NOME CARGO', 'NOME FUNCIONÁRIO', 'USUARIO', 'SENHA'],
    ['T.I', 'AUXILIAR INFORMATICA', 'EDUARDO DORNELES RIBEIRO', 'eduardo.dorneles', '123456'],
    [
      'RECURSOS HUMANOS',
      'ASSISTENTE ADMINISTRATIVO',
      'AMANDA MEDEIROS DA SILVA SOUZA',
      'amanda.souza',
      '123456',
    ],
    [
      'ATENDIMENTO',
      'SUPERVISOR DE RECEPCIONISTAS',
      'DANIELLE CLEIZE ARAUJO SILVA FOSSATI',
      'danielle.fossati',
      '123456',
    ],
    ['ATENDIMENTO', 'RECEPCIONISTA', "MARIANNA D'AVILA MADRUGA", 'marianna.madruga', '123456'],
    ['COMPRAS', 'SUPERVISOR DE COMPRAS', '', '', ''],
  ]);

  it('RH e TI viram admin, supervisor vira superior, o resto funcionário; cargo vago é ignorado', () => {
    const plano = planejarImportacao(linhas, ctx({ criarSetores: true }));
    expect(plano.problemas).toEqual([]);
    expect(plano.ignoradas).toBe(1);
    expect(plano.criar.map((c) => [c.username, c.role])).toEqual([
      ['eduardo.dorneles', 'ADMIN'],
      ['amanda.souza', 'ADMIN'],
      ['danielle.fossati', 'SUPERIOR'],
      ['marianna.madruga', 'FUNCIONARIO'],
    ]);
  });

  it('T.I usa o setor Tecnologia da Informação que já existe, e nomes em maiúsculas ficam legíveis', () => {
    const plano = planejarImportacao(linhas, ctx({ criarSetores: true }));
    expect(plano.criar[0]).toMatchObject({
      setor: 'Tecnologia da Informação',
      nome: 'Eduardo Dorneles Ribeiro',
      cargo: 'Auxiliar Informatica',
    });
    expect(plano.criar[1]?.nome).toBe('Amanda Medeiros da Silva Souza');
    expect(plano.criar[3]?.nome).toBe("Marianna D'Avila Madruga");
    expect(plano.setoresNovos).toEqual(['Atendimento']);
  });

  it('a coluna SENHA da planilha nunca é usada', () => {
    const plano = planejarImportacao(linhas, ctx({ criarSetores: true }));
    expect(JSON.stringify(plano)).not.toContain('123456');
  });
});
