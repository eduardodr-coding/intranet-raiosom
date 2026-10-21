import 'server-only';
import { prisma } from '@intranet/db';
import { isIP } from 'node:net';
import { ipDoCliente } from './auth/ip';

export interface RegistroAuditoria {
  actorId?: string | null;
  acao: string;
  entidade: string;
  entidadeId?: string | null;
  antes?: unknown;
  depois?: unknown;
}

/** Valores que NUNCA entram na trilha, mesmo que alguém passe o objeto inteiro. */
const SEGREDOS = new Set(['passwordHash', 'senha', 'senhaTemporaria', 'tokenHash', 'password']);

function limpar(valor: unknown): unknown {
  if (valor === undefined || valor === null) return undefined;
  return JSON.parse(
    JSON.stringify(valor, (chave, v) => (SEGREDOS.has(chave) ? '[omitido]' : v)),
  ) as unknown;
}

/**
 * Registra na trilha de auditoria (imutável no banco). Nunca derruba a ação: se o registro falhar,
 * o erro vai para o log do servidor e a operação segue.
 */
export async function registrarAuditoria(r: RegistroAuditoria): Promise<void> {
  try {
    const ip = await ipDoCliente();
    await prisma().auditLog.create({
      data: {
        actorId: r.actorId ?? null,
        acao: r.acao.slice(0, 60),
        entidade: r.entidade.slice(0, 60),
        entidadeId: r.entidadeId ? String(r.entidadeId).slice(0, 64) : null,
        antes: limpar(r.antes) as never,
        depois: limpar(r.depois) as never,
        ip: ip && isIP(ip) ? ip : null,
      },
    });
  } catch (e) {
    console.error('[auditoria] falha ao registrar', r.acao, e instanceof Error ? e.message : e);
  }
}
