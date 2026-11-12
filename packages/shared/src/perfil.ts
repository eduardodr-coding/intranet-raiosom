/**
 * Regras do "Editar perfil" (a própria pessoa edita nome, e-mail, telefone e foto). Valem no
 * navegador, para avisar na hora; o servidor (PHP ou Node) confere tudo de novo.
 */

export const PERFIL_NOME_MIN = 3;
export const PERFIL_NOME_MAX = 120;
export const PERFIL_EMAIL_MAX = 160;
/** Telefone com DDD (10 ou 11 dígitos), sem DDD (8 ou 9) ou ramal de 3 a 5 dígitos. */
export const PERFIL_TELEFONE_DIGITOS_MIN = 3;
export const PERFIL_TELEFONE_DIGITOS_MAX = 11;

const SO_DIGITOS = /\D+/g;

/**
 * Máscara de telefone brasileiro enquanto a pessoa digita:
 * `51999998888` -> `(51) 99999-8888`, `5133334444` -> `(51) 3333-4444`, `33334444` -> `3333-4444`.
 * Números curtos (ramal) ficam como estão.
 */
export function formatTelefone(valor: string): string {
  const d = valor.replace(SO_DIGITOS, '').slice(0, PERFIL_TELEFONE_DIGITOS_MAX);
  if (d.length <= 5) return d;
  if (d.length <= 8) return `${d.slice(0, 4)}-${d.slice(4)}`;
  if (d.length === 9) return `${d.slice(0, 5)}-${d.slice(5)}`;
  const ddd = `(${d.slice(0, 2)}) `;
  return d.length === 10
    ? `${ddd}${d.slice(2, 6)}-${d.slice(6)}`
    : `${ddd}${d.slice(2, 7)}-${d.slice(7)}`;
}

export function telefoneValido(valor: string): boolean {
  const n = valor.replace(SO_DIGITOS, '').length;
  return n >= PERFIL_TELEFONE_DIGITOS_MIN && n <= PERFIL_TELEFONE_DIGITOS_MAX;
}

/** Mesma checagem simples do servidor (PHP FILTER_VALIDATE_EMAIL): algo@dominio.tld. */
export function emailValido(valor: string): boolean {
  return valor.length <= PERFIL_EMAIL_MAX && /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(valor);
}

export interface PerfilEditavel {
  nome: string;
  email: string;
  telefone: string;
}

export type ErrosDoPerfil = Partial<Record<keyof PerfilEditavel, string>>;

/** Erros por campo (vazio = pode salvar). E-mail e telefone são opcionais, mas válidos se vierem. */
export function validarPerfil(d: PerfilEditavel): ErrosDoPerfil {
  const erros: ErrosDoPerfil = {};
  const nome = d.nome.trim();
  if (nome.length < PERFIL_NOME_MIN) erros.nome = 'Informe o nome completo';
  else if (nome.length > PERFIL_NOME_MAX) erros.nome = `Use no máximo ${PERFIL_NOME_MAX} letras`;
  const email = d.email.trim();
  if (email && !emailValido(email)) erros.email = 'E-mail inválido';
  const tel = d.telefone.trim();
  if (tel && !telefoneValido(tel)) erros.telefone = 'Telefone inválido. Use o DDD e o número';
  return erros;
}
