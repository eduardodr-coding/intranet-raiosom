'use server';

import { prisma, hashSenha, HASH_FALSO, verificarSenha } from '@intranet/db';
import { caminhoInterno, changePasswordSchema, loginSchema } from '@intranet/shared';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { registrarAuditoria } from '../auditoria';
import { JANELA_BLOQUEIO_MIN } from '../auth/config';
import { ipDoCliente } from '../auth/ip';
import { loginBloqueado, registrarTentativa } from '../auth/limite';
import { abrirSessao, fecharSessaoAtual, revogarSessoesDoUsuario } from '../auth/sessoes';
import { DemoSource } from '../data/demo-source';
import { isDemo } from '../demo';
import { DEMO_COOKIE, getSessaoId, getSession } from '../session';

export interface FormState {
  erro?: string;
  /** Usuário digitado, devolvido quando o login falha para a pessoa não ter de digitar de novo. */
  usuario?: string;
  campos?: Record<string, string>;
  ok?: string;
}

const MSG_INVALIDO = 'Usuário ou senha inválidos.';

/** Só aceita redirecionamento para caminhos internos (evita open redirect). */
function destinoSeguro(next: FormDataEntryValue | null): string {
  return caminhoInterno(next) ?? '/';
}

async function loginDemo(username: string): Promise<FormState | null> {
  const user = new DemoSource().sessionUser(username);
  if (!user) return { erro: MSG_INVALIDO, usuario: username };
  (await cookies()).set(DEMO_COOKIE, user.username, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    // Sem maxAge: cookie de sessão, some quando o navegador fecha (PCs compartilhados).
  });
  return null;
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
  const { username, password } = dados.data;

  if (isDemo()) {
    const erro = await loginDemo(username);
    if (erro) return erro;
    redirect(
      new DemoSource().sessionUser(username)?.mustChangePassword
        ? '/trocar-senha'
        : destinoSeguro(form.get('next')),
    );
  }

  const ip = await ipDoCliente();
  if (await loginBloqueado(username, ip)) {
    await registrarAuditoria({ acao: 'BLOQUEIO_LOGIN', entidade: 'Usuário', entidadeId: username });
    return {
      erro: `Muitas tentativas erradas. Aguarde ${JANELA_BLOQUEIO_MIN} minutos ou fale com a TI.`,
      usuario: username,
    };
  }

  const db = prisma();
  const user = await db.user.findUnique({ where: { username } });
  // Confere a senha SEMPRE (contra um hash de mentira se o usuário não existe): o tempo de
  // resposta não revela quais usuários existem.
  const confere = await verificarSenha(user?.passwordHash ?? HASH_FALSO, password);
  const ativo = !!user && user.status === 'ACTIVE' && !user.anonymizedAt;
  if (!user || !confere || !ativo) {
    await registrarTentativa(username, ip, false);
    await registrarAuditoria({
      actorId: user?.id ?? null,
      acao: 'FALHA_LOGIN',
      entidade: 'Usuário',
      entidadeId: user?.id ?? username,
    });
    return { erro: MSG_INVALIDO, usuario: username };
  }

  await registrarTentativa(username, ip, true);
  await abrirSessao(user.id);
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await registrarAuditoria({
    actorId: user.id,
    acao: 'ENTRAR',
    entidade: 'Usuário',
    entidadeId: user.id,
  });
  redirect(user.mustChangePassword ? '/trocar-senha' : destinoSeguro(form.get('next')));
}

export async function logout(): Promise<void> {
  if (isDemo()) {
    (await cookies()).delete(DEMO_COOKIE);
  } else {
    const user = await getSession();
    await fecharSessaoAtual();
    if (user)
      await registrarAuditoria({
        actorId: user.id,
        acao: 'SAIR',
        entidade: 'Usuário',
        entidadeId: user.id,
      });
  }
  redirect('/login');
}

/** Fim de sessão por falta de uso: encerra e volta ao login com o motivo. */
export async function encerrarPorInatividade(): Promise<void> {
  if (isDemo()) (await cookies()).delete(DEMO_COOKIE);
  else await fecharSessaoAtual();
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
  if (isDemo()) {
    return { ok: 'Senha validada. No modo demonstração nada é gravado.' };
  }

  const db = prisma();
  const atual = await db.user.findUnique({ where: { id: user.id } });
  if (!atual) redirect('/login');
  // Trocar a senha é ação sensível: a senha atual é exigida de novo e conta como tentativa.
  const ip = await ipDoCliente();
  if (await loginBloqueado(user.username, ip)) {
    return { erro: `Muitas tentativas erradas. Aguarde ${JANELA_BLOQUEIO_MIN} minutos.` };
  }
  if (!(await verificarSenha(atual.passwordHash, dados.data.currentPassword))) {
    await registrarTentativa(user.username, ip, false);
    return { campos: { currentPassword: 'A senha atual não confere' } };
  }
  await db.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashSenha(dados.data.newPassword), mustChangePassword: false },
  });
  // Derruba as OUTRAS sessões da pessoa (a atual continua).
  await revogarSessoesDoUsuario(user.id, (await getSessaoId()) ?? undefined);
  await registrarAuditoria({
    actorId: user.id,
    acao: 'TROCAR_SENHA',
    entidade: 'Usuário',
    entidadeId: user.id,
  });
  redirect('/');
}
