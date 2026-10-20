import { Inject, Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { ENV, type Env } from '../../config/env.js';

const METODOS_SEGUROS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Proteção contra CSRF para o cookie de sessão: requisições que alteram dados só valem se vierem
 * da origem do próprio front (WEB_ORIGIN). Navegadores sempre mandam Origin em POST/PUT/PATCH/
 * DELETE entre sites; sem o cabeçalho (curl, scripts da TI) a requisição passa, pois não vem de
 * uma página aberta no navegador de alguém. Complementa o SameSite=Lax do cookie.
 */
@Injectable()
export class OriginCheckMiddleware implements NestMiddleware {
  private readonly origemPermitida: string;

  constructor(@Inject(ENV) env: Env) {
    this.origemPermitida = new URL(env.WEB_ORIGIN).origin;
  }

  use(req: Request, res: Response, next: NextFunction): void {
    if (METODOS_SEGUROS.has(req.method)) return next();
    const origem = req.headers.origin;
    if (origem === undefined || origem === this.origemPermitida) return next();
    res.status(403).json({ statusCode: 403, message: 'Origem da requisição não permitida' });
  }
}

/** Respostas da API têm dado pessoal: nunca ficam em cache de navegador nem de proxy. */
export function semCache(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Pragma', 'no-cache');
  next();
}
