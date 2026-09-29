import { Inject, Injectable, Logger, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { BlockList, isIP } from 'node:net';
import { ENV, type Env } from '../../config/env.js';

/** Monta um verificador de IP a partir de CIDRs ("192.168.1.0/24", "::1/128"). */
export function createIpMatcher(cidrs: readonly string[]): (ip: string | undefined) => boolean {
  const lista = new BlockList();
  for (const c of cidrs) {
    const [addr = '', prefixo] = c.split('/');
    const tipo = isIP(addr) === 6 ? 'ipv6' : 'ipv4';
    lista.addSubnet(addr, prefixo ? Number(prefixo) : tipo === 'ipv4' ? 32 : 128, tipo);
  }
  return (ip) => {
    if (!ip) return false;
    // Express entrega IPv4 como "::ffff:192.168.1.10" quando o socket é IPv6.
    const limpo = ip.startsWith('::ffff:') && isIP(ip.slice(7)) === 4 ? ip.slice(7) : ip;
    const tipo = isIP(limpo);
    if (!tipo) return false;
    return lista.check(limpo, tipo === 6 ? 'ipv6' : 'ipv4');
  };
}

/**
 * Defesa em profundidade: o Nginx e o firewall já barram IPs de fora.
 * Aqui repetimos a regra usando o IP real (req.ip respeita TRUST_PROXY_HOPS).
 */
@Injectable()
export class IpAllowlistMiddleware implements NestMiddleware {
  private readonly logger = new Logger(IpAllowlistMiddleware.name);
  private readonly permitido: (ip: string | undefined) => boolean;

  constructor(@Inject(ENV) env: Env) {
    this.permitido = createIpMatcher(env.ALLOWED_CIDRS);
  }

  use(req: Request, res: Response, next: NextFunction): void {
    if (this.permitido(req.ip)) return next();
    this.logger.warn(
      { ip: req.ip, url: req.originalUrl },
      'Acesso bloqueado: IP fora da rede interna',
    );
    res.status(403).json({ statusCode: 403, message: 'Acesso permitido apenas na rede interna' });
  }
}
