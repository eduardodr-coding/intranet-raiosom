import { createParamDecorator, type ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Action } from '@intranet/shared';
import type { Request } from 'express';
import type { RequestUser } from './request-user.js';

export const PUBLIC_KEY = 'intranet:public';
export const CAN_KEY = 'intranet:can';

/** Rota aberta a visitantes sem login (leitura dentro da rede interna). */
export const Public = () => SetMetadata(PUBLIC_KEY, true);

/**
 * Exige que o perfil do usuário tenha TODAS as ações informadas.
 * Sem @Can, a rota exige apenas estar logado. Com @Public, nada é exigido.
 */
export const Can = (...acoes: Action[]) => SetMetadata(CAN_KEY, acoes);

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): RequestUser | undefined =>
    ctx.switchToHttp().getRequest<Request>().user,
);
