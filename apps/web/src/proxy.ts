import { type NextRequest, NextResponse } from 'next/server';
import { caminhoPublico, SESSAO_COOKIE } from '@/lib/sessao-cookie';

/**
 * Porta de entrada: sem cookie de sessão, qualquer página vai para /login (guardando para onde a
 * pessoa queria ir). É só a primeira barreira. Quem valida a sessão de verdade é o layout de
 * cada área (getSession), e a API repete a checagem de permissão.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (caminhoPublico(pathname) || request.cookies.has(SESSAO_COOKIE)) return NextResponse.next();

  const login = new URL('/login', request.url);
  if (pathname !== '/') login.searchParams.set('next', pathname + search);
  return NextResponse.redirect(login);
}

export const config = {
  // Tudo, menos os arquivos estáticos do Next e da pasta public.
  matcher: ['/((?!_next/static|_next/image|brand/|favicon.ico).*)'],
};
