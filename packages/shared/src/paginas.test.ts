import { describe, expect, it } from 'vitest';
import { buscarPaginas } from './paginas.js';

const titulos = (q: string, role: Parameters<typeof buscarPaginas>[1] = 'FUNCIONARIO') =>
  buscarPaginas(q, role).map((p) => p.titulo);

describe('buscarPaginas', () => {
  it('"ramal" e "ramais" levam à página de Ramais', () => {
    expect(titulos('ramal')[0]).toBe('Ramais e Contatos');
    expect(titulos('ramais')[0]).toBe('Ramais e Contatos');
    expect(titulos('RAMAIS')[0]).toBe('Ramais e Contatos');
  });

  it('ignora acento e acha por sinônimo', () => {
    expect(titulos('convênios')).toContain('Convênios');
    expect(titulos('medico')).toContain('Corpo Clínico');
    expect(titulos('telefone')).toContain('Ramais e Contatos');
    expect(titulos('senha')).toContain('Trocar senha');
    expect(titulos('mensagem')).toContain('Chat');
  });

  it('tela do painel só aparece para quem tem a permissão', () => {
    expect(titulos('auditoria', 'FUNCIONARIO')).toEqual([]);
    expect(titulos('auditoria', 'SUPERIOR')).toEqual([]);
    expect(titulos('auditoria', 'ADMIN')).toContain('Administração: Auditoria');
    expect(titulos('ramais', 'FUNCIONARIO')).not.toContain('Administração: Ramais');
    expect(titulos('ramais', 'SUPERIOR')).toContain('Administração: Ramais');
    expect(titulos('importar', 'SUPERIOR')).toEqual([]);
    expect(titulos('importar', 'ADMIN')).toContain('Importar usuários por planilha');
  });

  it('termo curto demais ou sem relação não acha nada', () => {
    expect(titulos('r')).toEqual([]);
    expect(titulos('xyzabc')).toEqual([]);
  });
});
