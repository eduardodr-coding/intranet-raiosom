import argon2 from 'argon2';
import { randomInt } from 'node:crypto';

// Parâmetros recomendados pela OWASP para argon2id (19 MiB, 2 iterações, 1 thread).
const OPCOES = {
  type: argon2.argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
} as const;

export function hashSenha(senha: string): Promise<string> {
  return argon2.hash(senha, OPCOES);
}

export async function verificarSenha(hash: string, senha: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, senha);
  } catch {
    return false;
  }
}

/**
 * Hash de uma senha qualquer, calculado uma vez. Quando o usuário não existe, o login ainda
 * confere a senha contra ele, para o tempo de resposta não revelar se o usuário existe.
 */
export const HASH_FALSO = await hashSenha('senha-que-ninguem-usa-0000');

/** Repetições e sequências que qualquer um chutaria (111111, 123456, 654321...). */
const fraca = (s: string) =>
  /^(\d)\1{5}$/.test(s) || '0123456789'.includes(s) || '9876543210'.includes(s);

/**
 * Senha provisória: 6 números aleatórios (criptograficamente seguros), fáceis de ditar. Vale só até
 * o primeiro acesso, quando a troca por uma senha de verdade é obrigatória; o bloqueio por
 * tentativas (5 erros = 15 minutos) protege a janela até lá.
 */
export function gerarSenhaTemporaria(): string {
  for (;;) {
    const senha = String(randomInt(0, 1_000_000)).padStart(6, '0');
    if (!fraca(senha)) return senha;
  }
}
