/**
 * Nomes dos cookies de sessão. Ficam fora de session.ts (que é server-only) porque o proxy também
 * precisa deles.
 * - SESSAO_COOKIE: sessão real. Guarda um token aleatório; só o hash dele existe no banco.
 * - DEMO_COOKIE: só no modo demonstração (desenvolvimento): guarda o nome do usuário de teste.
 */
export const SESSAO_COOKIE = 'rs_sessao';
export const DEMO_COOKIE = 'rs_demo_user';

/** Caminhos abertos sem login: só a tela de entrada e os arquivos estáticos da marca. */
export function caminhoPublico(pathname: string): boolean {
  return (
    pathname === '/login' ||
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/brand/') ||
    pathname === '/favicon.ico'
  );
}
