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

/** Sem letras e números que se confundem (0/O, 1/l/I): a senha é ditada ou escrita à mão. */
const ALFABETO = 'abcdefghjkmnpqrstuvwxyz23456789';

/** Senha temporária no formato Rs-xxxx-xxxx-xxxx (aleatória, criptograficamente segura). */
export function gerarSenhaTemporaria(): string {
  const bloco = () =>
    Array.from({ length: 4 }, () => ALFABETO[randomInt(ALFABETO.length)]).join('');
  return `Rs-${bloco()}-${bloco()}-${bloco()}`;
}
