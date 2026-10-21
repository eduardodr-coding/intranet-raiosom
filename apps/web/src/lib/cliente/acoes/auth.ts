'use client';

import { caminhoInterno, changePasswordSchema, loginSchema } from '@intranet/shared';
import { enviarAcao, irPara } from '../api';

/** Mesmos nomes e retornos de lib/actions/auth, para o site em páginas prontas (API em PHP). */
export interface FormState {
  erro?: string;
  usuario?: string;
  campos?: Record<string, string>;
  ok?: string;
}

function campos(issues: readonly { path: PropertyKey[]; message: string }[]) {
  const c: Record<string, string> = {};
  for (const i of issues) c[String(i.path[0])] ??= i.message;
  return c;
}

export async function login(_prev: FormState, form: FormData): Promise<FormState> {
  const dados = loginSchema.safeParse({
    username: form.get('username'),
    password: form.get('password'),
  });
  if (!dados.success) {
    return {
      campos: campos(dados.error.issues),
      usuario: String(form.get('username') ?? '').slice(0, 64),
    };
  }
  const r = await enviarAcao<{ erro?: string; trocarSenha?: boolean }>('login', {
    username: dados.data.username,
    password: dados.data.password,
  });
  if (r.erro) return { erro: r.erro, usuario: dados.data.username };
  irPara(r.trocarSenha ? '/trocar-senha' : (caminhoInterno(form.get('next')) ?? '/'));
  // A página recarrega; até lá o botão continua em "Entrando...".
  return new Promise<FormState>(() => {});
}

export async function logout(): Promise<void> {
  await enviarAcao('sair').catch(() => undefined);
  irPara('/login');
}

export async function encerrarPorInatividade(): Promise<void> {
  await enviarAcao('sair').catch(() => undefined);
  irPara('/login?motivo=inatividade');
}

export async function changePassword(_prev: FormState, form: FormData): Promise<FormState> {
  const dados = changePasswordSchema.safeParse({
    currentPassword: form.get('currentPassword'),
    newPassword: form.get('newPassword'),
    confirmPassword: form.get('confirmPassword'),
  });
  if (!dados.success) return { campos: campos(dados.error.issues) };
  const r = await enviarAcao<FormState>('trocar-senha', {
    currentPassword: dados.data.currentPassword,
    newPassword: dados.data.newPassword,
  });
  if (r.erro || r.campos) return r;
  irPara('/');
  return new Promise<FormState>(() => {});
}
