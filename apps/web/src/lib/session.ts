import 'server-only';
import { type Action, can, type SessionUser } from '@intranet/shared';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { sessaoValida } from './auth/sessoes';
import { DemoSource } from './data/demo-source';
import { urlArquivo } from './data/real-source';
import { isDemo } from './demo';
import { DEMO_COOKIE } from './sessao-cookie';

export { DEMO_COOKIE };

/**
 * Usuário logado ou null. A intranet inteira exige login (ver proxy.ts); o null só chega às
 * telas públicas, como o próprio /login. Em produção a sessão é conferida no banco a cada
 * requisição (não revogada, dentro do teto, não ociosa, usuário ativo).
 */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  // Ler os cookies ANTES de qualquer retorno marca a rota como dinâmica. Sem isso o Next
  // pré-renderiza no build páginas que dependem de login (e congela o redirect para /login).
  const store = await cookies();
  if (isDemo()) {
    const username = store.get(DEMO_COOKIE)?.value;
    return username ? new DemoSource().sessionUser(username) : null;
  }
  const s = await sessaoValida();
  if (!s) return null;
  const { user } = s;
  return {
    id: user.id,
    nome: user.nome,
    username: user.username,
    role: user.role,
    setor: user.setor
      ? {
          id: user.setor.id,
          nome: user.setor.nome,
          sigla: user.setor.sigla,
          unidade: user.setor.unidade,
        }
      : null,
    cargo: user.cargo,
    avatarUrl: user.avatarKey ? urlArquivo('avatar', user.id, user.updatedAt) : null,
    themePref: user.themePref,
    mustChangePassword: user.mustChangePassword,
    email: user.email,
    telefone: user.telefoneInterno,
  };
});

/** Id da sessão atual (só no modo real), para não derrubar a própria sessão ao trocar a senha. */
export const getSessaoId = cache(async (): Promise<string | null> => {
  if (isDemo()) return null;
  return (await sessaoValida())?.sessaoId ?? null;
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
 * digite.
 */
export async function requireActiveSession(): Promise<SessionUser> {
  const user = await getSession();
  if (!user) redirect('/login');
  if (user.mustChangePassword) redirect('/trocar-senha');
  return user;
}

/** Exige login e permissão. Esconder botão no front é só UX; cada ação do servidor repete a checagem. */
export async function requirePermission(action: Action, next: string): Promise<SessionUser> {
  const user = await requireSession(next);
  if (user.mustChangePassword) redirect('/trocar-senha');
  if (!can(user.role, action)) redirect('/sem-permissao');
  return user;
}
