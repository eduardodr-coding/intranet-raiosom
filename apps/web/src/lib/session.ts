import 'server-only';
import { type Action, can, type SessionUser } from '@intranet/shared';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { DemoSource } from './data/demo-source';
import { isDemo } from './demo';
import { SESSAO_COOKIE } from './sessao-cookie';

export const DEMO_COOKIE = SESSAO_COOKIE;

/**
 * Usuário logado ou null. A intranet inteira exige login (ver proxy.ts); o null só chega às
 * telas públicas, como o próprio /login.
 * Fase 2: troca o modo demo por GET /api/auth/me repassando o cookie httpOnly da sessão.
 */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  // Ler os cookies ANTES de qualquer retorno marca a rota como dinâmica. Sem isso o Next
  // pré-renderiza no build páginas que dependem de login (e congela o redirect para /login).
  const store = await cookies();
  if (!isDemo()) return null;
  const username = store.get(DEMO_COOKIE)?.value;
  return username ? new DemoSource().sessionUser(username) : null;
});

/** Exige login; manda para /login?next=... quando não houver sessão. */
export async function requireSession(next: string): Promise<SessionUser> {
  const user = await getSession();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

/**
 * Sessão para usar a intranet: exige login E senha já trocada. Quem entrou com a senha temporária
 * (criada ou resetada pela TI) só consegue chegar a /trocar-senha até trocá-la, por mais URLs que
 * digite. Fase 2: a API também responde 403 PASSWORD_CHANGE_REQUIRED fora da rota de senha.
 */
export async function requireActiveSession(): Promise<SessionUser> {
  const user = await getSession();
  if (!user) redirect('/login');
  if (user.mustChangePassword) redirect('/trocar-senha');
  return user;
}

/** Exige login e permissão. Esconder botão no front é só UX; a API repete a checagem. */
export async function requirePermission(action: Action, next: string): Promise<SessionUser> {
  const user = await requireSession(next);
  if (user.mustChangePassword) redirect('/trocar-senha');
  if (!can(user.role, action)) redirect('/sem-permissao');
  return user;
}
