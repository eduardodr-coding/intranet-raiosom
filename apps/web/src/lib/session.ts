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

/** Exige login e permissão. Esconder botão no front é só UX; a API repete a checagem. */
export async function requirePermission(action: Action, next: string): Promise<SessionUser> {
  const user = await requireSession(next);
  if (!can(user.role, action)) redirect('/sem-permissao');
  return user;
}
