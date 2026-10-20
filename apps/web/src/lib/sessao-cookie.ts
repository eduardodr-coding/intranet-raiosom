/**
 * Nome do cookie de sessão. Fica fora de session.ts (que é server-only) porque o proxy também
 * precisa dele. Fase 2: passa a ser o cookie httpOnly da sessão emitido pela API.
 */
export const SESSAO_COOKIE = 'rs_demo_user';

/** Caminhos abertos sem login: só a tela de entrada e os arquivos estáticos da marca. */
export function caminhoPublico(pathname: string): boolean {
  return (
    pathname === '/login' ||
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/brand/') ||
    pathname === '/favicon.ico'
  );
}
