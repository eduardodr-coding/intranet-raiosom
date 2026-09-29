import 'server-only';

/**
 * Modo demonstração: o front usa os dados fictícios do Figma e um login simulado,
 * para revisar as telas antes da API existir. Desligado por padrão e proibido em produção.
 */
export function isDemo(): boolean {
  if (process.env.INTRANET_DEMO !== '1') return false;
  if (process.env.NODE_ENV === 'production' && process.env.INTRANET_DEMO_ALLOW_PROD !== '1') {
    return false;
  }
  return true;
}
