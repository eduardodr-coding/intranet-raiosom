import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { type Action, can } from '@intranet/shared';
import type { Request } from 'express';
import { CAN_KEY, PUBLIC_KEY } from './decorators.js';
import type { RequestUser } from './request-user.js';

/**
 * Guard global: toda rota exige login, exceto as marcadas com @Public.
 * A mesma checagem (assertCan) é usada antes de cada evento de escrita no Socket.IO.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const alvos = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC_KEY, alvos)) return true;

    const user = ctx.switchToHttp().getRequest<Request>().user;
    // SOMA o @Can da classe com o do método: o do método só acrescenta exigências, nunca
    // afrouxa a da classe.
    const acoes = this.reflector.getAllAndMerge<Action[]>(CAN_KEY, alvos) ?? [];
    assertCan(user, ...acoes);
    return true;
  }
}

export function assertCan(
  user: RequestUser | undefined,
  ...acoes: Action[]
): asserts user is RequestUser {
  if (!user) throw new UnauthorizedException('Faça login para continuar');
  if (acoes.some((a) => !can(user.role, a))) {
    throw new ForbiddenException('Seu perfil não permite esta ação');
  }
}
