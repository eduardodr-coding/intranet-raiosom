import 'server-only';
import { headers } from 'next/headers';
import { isIP } from 'node:net';

/**
 * IP do cliente, para auditoria e bloqueio por tentativas. Atrás do proxy da hospedagem o IP real
 * vem em X-Forwarded-For; o primeiro valor é o do cliente. Só vale se o proxy da hospedagem
 * sobrescreve esse cabeçalho (o normal). Valor que não seja IP é ignorado.
 */
export async function ipDoCliente(): Promise<string | null> {
  const h = await headers();
  const bruto = h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? h.get('x-real-ip')?.trim();
  return bruto && isIP(bruto) ? bruto : null;
}

export async function agenteDoCliente(): Promise<string | null> {
  const ua = (await headers()).get('user-agent');
  return ua ? ua.slice(0, 300) : null;
}
