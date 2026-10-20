import 'server-only';

/**
 * Modo demonstração: o front usa os dados fictícios do Figma e um login simulado,
 * para revisar as telas antes da API existir. Desligado por padrão e proibido em produção.
 */
export function isDemo(): boolean {
  // Sem válvula de escape: em produção o modo demonstração NUNCA liga, nem por variável. Ele
  // aceita qualquer senha e o cookie é só o nome do usuário.
  if (process.env.NODE_ENV === 'production') return false;
  return process.env.INTRANET_DEMO === '1';
}
