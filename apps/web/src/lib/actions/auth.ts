'use server';

import { caminhoInterno, changePasswordSchema, loginSchema } from '@intranet/shared';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { DemoSource } from '../data/demo-source';
import { isDemo } from '../demo';
import { DEMO_COOKIE, getSession } from '../session';

export interface FormState {
  erro?: string;
  /** Usuário digitado, devolvido quando o login falha para a pessoa não ter de digitar de novo. */
  usuario?: string;
  campos?: Record<string, string>;
  ok?: string;
}

/** Só aceita redirecionamento para caminhos internos (evita open redirect). */
function destinoSeguro(next: FormDataEntryValue | null): string {
  return caminhoInterno(next) ?? '/';
}

export async function login(_prev: FormState, form: FormData): Promise<FormState> {
  const dados = loginSchema.safeParse({
    username: form.get('username'),
    password: form.get('password'),
  });
  if (!dados.success) {
    const campos: Record<string, string> = {};
    for (const issue of dados.error.issues) campos[String(issue.path[0])] = issue.message;
    return { campos, usuario: String(form.get('username') ?? '').slice(0, 64) };
  }

  if (!isDemo()) {
    // Fase 2: POST /api/auth/login; a API grava o cookie httpOnly da sessão (Redis).
    return {
      erro: 'Login indisponível: a API de autenticação entra na Fase 2.',
      usuario: dados.data.username,
    };
  }

  const user = new DemoSource().sessionUser(dados.data.username);
  if (!user) return { erro: 'Usuário ou senha inválidos.', usuario: dados.data.username };

  (await cookies()).set(DEMO_COOKIE, user.username, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    // Sem maxAge: cookie de sessão, some quando o navegador fecha (PCs compartilhados).
  });
  redirect(user.mustChangePassword ? '/trocar-senha' : destinoSeguro(form.get('next')));
}

export async function logout(): Promise<void> {
  (await cookies()).delete(DEMO_COOKIE);
  redirect('/login');
}

/** Fim de sessão por falta de uso: apaga o cookie e volta ao login com o motivo. */
export async function encerrarPorInatividade(): Promise<void> {
  (await cookies()).delete(DEMO_COOKIE);
  redirect('/login?motivo=inatividade');
}

export async function changePassword(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await getSession();
  if (!user) redirect('/login?next=/trocar-senha');
  const dados = changePasswordSchema.safeParse({
    currentPassword: form.get('currentPassword'),
    newPassword: form.get('newPassword'),
    confirmPassword: form.get('confirmPassword'),
  });
  if (!dados.success) {
    const campos: Record<string, string> = {};
    for (const issue of dados.error.issues) campos[String(issue.path[0])] ??= issue.message;
    return { campos };
  }
  // Fase 2: POST /api/auth/password (revoga as outras sessões do usuário).
  return { ok: 'Senha validada. A gravação entra junto com a API de autenticação (Fase 2).' };
}
