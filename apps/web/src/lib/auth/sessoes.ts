import 'server-only';
import { prisma } from '@intranet/db';
import { createHash, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { BASE_PATH } from '../caminho-base';
import { SESSAO_COOKIE } from '../sessao-cookie';
import { SESSAO_MAX_HORAS, SESSAO_OCIOSA_MIN } from './config';
import { agenteDoCliente, ipDoCliente } from './ip';

const hashDoToken = (token: string) => createHash('sha256').update(token).digest('hex');

const opcoesDoCookie = () => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  // O cookie só vale dentro de /intranet: o resto do raiosom.com.br nunca o recebe.
  path: BASE_PATH || '/',
});

/** Cria a sessão e grava o cookie (sem maxAge: some quando o navegador fecha). */
export async function abrirSessao(userId: string): Promise<void> {
  const token = randomBytes(32).toString('base64url');
  const agora = Date.now();
  await prisma().sessao.create({
    data: {
      userId,
      tokenHash: hashDoToken(token),
      expiraEm: new Date(agora + SESSAO_MAX_HORAS * 3_600_000),
      ip: await ipDoCliente(),
      userAgent: await agenteDoCliente(),
    },
  });
  (await cookies()).set(SESSAO_COOKIE, token, opcoesDoCookie());
}

/** Encerra a sessão deste navegador (no banco e no cookie). */
export async function fecharSessaoAtual(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSAO_COOKIE)?.value;
  if (token) {
    await prisma().sessao.updateMany({
      where: { tokenHash: hashDoToken(token), revogadaEm: null },
      data: { revogadaEm: new Date() },
    });
  }
  store.set(SESSAO_COOKIE, '', { ...opcoesDoCookie(), maxAge: 0 });
}

/** Derruba todas as sessões da pessoa (troca de senha, reset, desligamento). */
export async function revogarSessoesDoUsuario(userId: string, exceto?: string): Promise<void> {
  await prisma().sessao.updateMany({
    where: { userId, revogadaEm: null, ...(exceto ? { NOT: { id: exceto } } : {}) },
    data: { revogadaEm: new Date() },
  });
}

function carregarUsuario(id: string) {
  return prisma().user.findUnique({ where: { id }, include: { setor: true } });
}

export interface SessaoValida {
  sessaoId: string;
  user: NonNullable<Awaited<ReturnType<typeof carregarUsuario>>>;
}

/** Lê o cookie e confere TUDO no banco: não revogada, dentro do teto, não ociosa e usuário ativo. */
export async function sessaoValida(): Promise<SessaoValida | null> {
  const token = (await cookies()).get(SESSAO_COOKIE)?.value;
  if (!token) return null;
  const s = await prisma().sessao.findUnique({ where: { tokenHash: hashDoToken(token) } });
  const agora = Date.now();
  if (
    !s ||
    s.revogadaEm ||
    s.expiraEm.getTime() <= agora ||
    agora - s.ultimoUsoEm.getTime() > SESSAO_OCIOSA_MIN * 60_000
  ) {
    return null;
  }
  const user = await carregarUsuario(s.userId);
  if (!user || user.status !== 'ACTIVE' || user.anonymizedAt) return null;
  // Renova o "último uso" no máximo uma vez por minuto (não escrever no banco a cada clique).
  if (agora - s.ultimoUsoEm.getTime() > 60_000) {
    await prisma().sessao.update({ where: { id: s.id }, data: { ultimoUsoEm: new Date(agora) } });
  }
  return { sessaoId: s.id, user };
}
