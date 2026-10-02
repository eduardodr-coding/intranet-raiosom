/**
 * Preferência de tema (Sistema / Claro / Escuro). Vale para cliente e servidor.
 *
 * Fonte da verdade: o cookie `rs_tema`. O servidor lê o cookie para renderizar o <html> já
 * no tema certo, e o next-themes é alinhado a ele antes da primeira pintura (ver app/layout.tsx).
 */
export const TEMAS = ['system', 'light', 'dark'] as const;
export type Tema = (typeof TEMAS)[number];

export const TEMA_COOKIE = 'rs_tema';
/** Chave do localStorage usada pelo next-themes (padrão da biblioteca). */
export const TEMA_STORAGE_KEY = 'theme';
const UM_ANO = 365 * 86_400;

export function parseTema(valor: string | null | undefined): Tema | null {
  return TEMAS.includes(valor as Tema) ? (valor as Tema) : null;
}

/** Linha de `document.cookie` para gravar a preferência no navegador. */
export function cookieDoTema(tema: Tema, https: boolean): string {
  return `${TEMA_COOKIE}=${tema}; path=/; max-age=${UM_ANO}; samesite=lax${https ? '; secure' : ''}`;
}
