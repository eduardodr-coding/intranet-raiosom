import type { Role } from '@intranet/shared';

/** Usuário autenticado anexado à requisição pelo middleware de sessão (Fase 2). */
export interface RequestUser {
  id: string;
  role: Role;
  sessionId: string;
}
