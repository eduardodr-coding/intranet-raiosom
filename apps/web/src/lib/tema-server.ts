import 'server-only';
import { cookies } from 'next/headers';
import { parseTema, TEMA_COOKIE, type Tema } from './tema';

/**
 * Tema escolhido neste navegador (cookie), ou null quando a pessoa nunca escolheu.
 *
 * TODO(auth, Fase 2): sincronizar com users.theme_pref. No login, a API grava este cookie a
 * partir de users.theme_pref (a escolha passa a seguir a pessoa entre dispositivos); a troca
 * de tema com sessão ativa também salva na API (ver o outro TODO em components/layout/theme.tsx).
 * Visitantes e a tela de login continuam só com o cookie.
 */
export async function getTemaDoCookie(): Promise<Tema | null> {
  return parseTema((await cookies()).get(TEMA_COOKIE)?.value);
}
