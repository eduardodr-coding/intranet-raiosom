import { describe, expect, it } from 'vitest';
import { emailValido, formatTelefone, telefoneValido, validarPerfil } from './perfil.js';

describe('formatTelefone', () => {
  it('aplica a máscara conforme o tamanho', () => {
    expect(formatTelefone('2201')).toBe('2201');
    expect(formatTelefone('33334444')).toBe('3333-4444');
    expect(formatTelefone('999998888')).toBe('99999-8888');
    expect(formatTelefone('5133334444')).toBe('(51) 3333-4444');
    expect(formatTelefone('51999998888')).toBe('(51) 99999-8888');
  });
  it('ignora letras e corta o excesso', () => {
    expect(formatTelefone('(51) 99999-8888 ramal 3')).toBe('(51) 99999-8888');
    expect(formatTelefone('abc')).toBe('');
  });
});

describe('telefoneValido', () => {
  it('aceita ramal, número local e com DDD', () => {
    expect(telefoneValido('2201')).toBe(true);
    expect(telefoneValido('(51) 99999-8888')).toBe(true);
  });
  it('recusa curto demais e longo demais', () => {
    expect(telefoneValido('12')).toBe(false);
    expect(telefoneValido('551999998888')).toBe(false);
  });
});

describe('emailValido', () => {
  it('confere o formato', () => {
    expect(emailValido('ana@raiosom.com.br')).toBe(true);
    expect(emailValido('ana@raiosom')).toBe(false);
    expect(emailValido('ana raiosom.com')).toBe(false);
  });
});

describe('validarPerfil', () => {
  it('exige o nome e aceita e-mail e telefone vazios', () => {
    expect(validarPerfil({ nome: '  ', email: '', telefone: '' }).nome).toBeDefined();
    expect(validarPerfil({ nome: 'Ana Souza', email: '', telefone: '' })).toEqual({});
  });
  it('aponta e-mail e telefone inválidos', () => {
    const e = validarPerfil({ nome: 'Ana Souza', email: 'x', telefone: '1' });
    expect(e.email).toBeDefined();
    expect(e.telefone).toBeDefined();
  });
});
