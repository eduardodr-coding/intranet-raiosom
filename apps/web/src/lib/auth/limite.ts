import 'server-only';
import { prisma } from '@intranet/db';
import { JANELA_BLOQUEIO_MIN, LIMITE_FALHAS_IP, LIMITE_FALHAS_USUARIO } from './config';

const desde = () => new Date(Date.now() - JANELA_BLOQUEIO_MIN * 60_000);

/**
 * Bloqueado? Conta as FALHAS na janela para o usuário digitado (exista ou não: assim a mensagem
 * não revela quais usuários existem) e para o IP.
 */
export async function loginBloqueado(username: string, ip: string | null): Promise<boolean> {
  const db = prisma();
  const falhasUsuario = await db.tentativaLogin.count({
    where: { username, sucesso: false, criadaEm: { gte: desde() } },
  });
  if (falhasUsuario >= LIMITE_FALHAS_USUARIO) return true;
  if (!ip) return false;
  const falhasIp = await db.tentativaLogin.count({
    where: { ip, sucesso: false, criadaEm: { gte: desde() } },
  });
  return falhasIp >= LIMITE_FALHAS_IP;
}

export async function registrarTentativa(
  username: string,
  ip: string | null,
  sucesso: boolean,
): Promise<void> {
  const db = prisma();
  await db.tentativaLogin.create({ data: { username: username.slice(0, 64), ip, sucesso } });
  if (sucesso) {
    // Um acerto zera o contador do usuário.
    await db.tentativaLogin.deleteMany({ where: { username, sucesso: false } });
  }
  // Limpeza oportunista: nada de tentativa ou sessão com mais de um dia fica no banco.
  if (Math.random() < 0.02) {
    const limite = new Date(Date.now() - 86_400_000);
    await db.tentativaLogin.deleteMany({ where: { criadaEm: { lt: limite } } });
    await db.sessao.deleteMany({ where: { expiraEm: { lt: limite } } });
  }
}
