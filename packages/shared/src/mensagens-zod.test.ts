import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { medicoSchema, ramalSchema } from './index.js';

const primeiroErro = (r: { success: boolean; error?: z.ZodError }) => r.error?.issues[0]?.message;

describe('mensagens de validação em português', () => {
  it('campo ausente é obrigatório', () => {
    expect(primeiroErro(z.object({ a: z.string() }).safeParse({}))).toBe('Campo obrigatório');
  });

  it('texto curto e longo demais', () => {
    expect(primeiroErro(z.string().min(3).safeParse('ab'))).toBe('Use pelo menos 3 caracteres');
    expect(primeiroErro(z.string().max(2).safeParse('abc'))).toBe('Use no máximo 2 caracteres');
    expect(primeiroErro(z.string().min(1).safeParse(''))).toBe('Campo obrigatório');
  });

  it('lista vazia, e-mail e opção fora da lista', () => {
    expect(primeiroErro(z.array(z.string()).min(1).safeParse([]))).toBe(
      'Escolha pelo menos 1 opção',
    );
    expect(primeiroErro(z.email().safeParse('x'))).toBe('E-mail inválido');
    expect(primeiroErro(z.enum(['A', 'B']).safeParse('C'))).toBe('Escolha uma das opções da lista');
  });

  it('mensagem escrita no schema continua valendo', () => {
    const r = medicoSchema.safeParse({ nome: '', crm: '', especialidade: '' });
    expect(r.error?.issues.map((i) => i.message)).toContain('Informe o nome do médico');
  });

  it('nenhum erro dos schemas de cadastro sai em inglês', () => {
    const r = ramalSchema.safeParse({});
    const msgs = r.error?.issues.map((i) => i.message) ?? [];
    expect(msgs.length).toBeGreaterThan(0);
    for (const m of msgs) expect(m).not.toMatch(/expected|Too |Invalid input/);
  });
});
