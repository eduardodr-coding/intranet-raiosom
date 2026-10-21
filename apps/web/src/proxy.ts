import { type NextRequest, NextResponse } from 'next/server';
import { caminhoPublico, DEMO_COOKIE, SESSAO_COOKIE } from '@/lib/sessao-cookie';

/**
 * Política de conteúdo por requisição, com nonce: só roda script que o próprio servidor marcou.
 * - Sem 'unsafe-eval' em produção; sem fontes, imagens ou conexões de fora (a intranet é interna).
 * - style-src com 'unsafe-inline' porque o React usa o atributo style (tamanhos de avatar etc.).
 * - `upgrade-insecure-requests` e HSTS só com INTRANET_HTTPS=1 (HTTPS já funcionando no domínio).
 */
function politicaDeConteudo(nonce: string): string {
  const dev = process.env.NODE_ENV === 'development';
  return [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' blob: data:`,
    `font-src 'self'`,
    `connect-src 'self'${dev ? ' ws:' : ''}`,
    `media-src 'self' blob:`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    // Com HTTPS no ar, qualquer recurso http:// é promovido a https:// em vez de ser bloqueado.
    ...(process.env.INTRANET_HTTPS === '1' ? ['upgrade-insecure-requests'] : []),
  ].join('; ');
}

/**
 * Porta de entrada: sem cookie de sessão, qualquer página vai para /login (guardando para onde a
 * pessoa queria ir). É só a primeira barreira. Quem valida a sessão de verdade é a camada de dados
 * e o layout de cada área, e a API repete a checagem de permissão. Aqui também sai a CSP.
 */
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const csp = politicaDeConteudo(nonce);

  const { pathname, search } = request.nextUrl;
  let resposta: NextResponse;
  if (
    caminhoPublico(pathname) ||
    request.cookies.has(SESSAO_COOKIE) ||
    request.cookies.has(DEMO_COOKIE)
  ) {
    const cabecalhos = new Headers(request.headers);
    cabecalhos.set('x-nonce', nonce);
    cabecalhos.set('Content-Security-Policy', csp);
    resposta = NextResponse.next({ request: { headers: cabecalhos } });
  } else {
    // clone() mantém o basePath (/intranet) que o Next acrescenta na saída.
    const login = request.nextUrl.clone();
    login.pathname = '/login';
    login.search = '';
    if (pathname !== '/') login.searchParams.set('next', pathname + search);
    resposta = NextResponse.redirect(login);
  }
  resposta.headers.set('Content-Security-Policy', csp);
  return resposta;
}

export const config = {
  // Tudo, menos os arquivos estáticos do Next e da pasta public.
  matcher: ['/((?!_next/|brand/|favicon.ico).*)'],
};
