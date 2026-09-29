import argon2 from 'argon2';

// Parâmetros recomendados pela OWASP para argon2id (19 MiB, 2 iterações, 1 thread).
const OPCOES = {
  type: argon2.argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
} as const;

export function hashPassword(senha: string): Promise<string> {
  return argon2.hash(senha, OPCOES);
}

export async function verifyPassword(hash: string, senha: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, senha);
  } catch {
    return false;
  }
}
