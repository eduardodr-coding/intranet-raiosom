import type { Role } from './enums.js';

/**
 * Todas as ações verificadas pelo backend (guard por rota e por evento de socket).
 * Esconder botão no front é só UX: a regra vale na API.
 */
export const ACTIONS = [
  // Mural
  'post:react',
  'comment:create',
  'comment:update:own',
  'comment:delete:own',
  'post:create',
  'post:update:any',
  'post:delete:any',
  'comment:moderate',
  'banner:write',
  // Diretório: convênios, corpo clínico, ramais, celulares, sobreaviso, serviços e eventos
  'directory:write',
  // Endereços dos sistemas externos (Webmail, PACS, Canal de Ética...): quem os troca pode desviar
  // as senhas da clínica para uma página falsa, então fica com a gestão (Supervisor e Admin).
  'links:write',
  // Cada pessoa cuida do próprio sobreaviso e dos próprios telefones (celulares internos)
  'contato:own',
  // CIPA e Brigadistas: quem faz parte de cada equipe (Superior e Admin)
  'equipe:write',
  // Chat
  'chat:use',
  'chat:group:create',
  'chat:group:manage',
  // Relatório de uso do chat (quem usa, quanto e quando). Supervisor vê o próprio setor.
  'chat:report',
  // Conta própria
  'profile:update:own',
  // Administração
  'user:read',
  'user:create',
  'user:update',
  'user:disable',
  'user:role:change',
  'user:password:reset',
  'user:anonymize',
  'audit:read',
] as const;
export type Action = (typeof ACTIONS)[number];

const FUNCIONARIO = [
  'post:react',
  'comment:create',
  'comment:update:own',
  'comment:delete:own',
  'chat:use',
  'profile:update:own',
  'contato:own',
] as const satisfies readonly Action[];

const SUPERIOR = [
  ...FUNCIONARIO,
  'post:create',
  'post:update:any',
  'comment:moderate',
  'banner:write',
  'directory:write',
  'links:write',
  'equipe:write',
  'chat:group:create',
  'chat:group:manage',
  'chat:report',
] as const satisfies readonly Action[];

const ADMIN = [
  ...SUPERIOR,
  // Excluir a publicação de qualquer pessoa: só o Administrador. O Superior apaga as próprias.
  'post:delete:any',
  'user:read',
  'user:create',
  'user:update',
  'user:disable',
  'user:role:change',
  'user:password:reset',
  'user:anonymize',
  'audit:read',
] as const satisfies readonly Action[];

/** Matriz role -> ações. Os perfis são cumulativos. */
export const PERMISSIONS: Readonly<Record<Role, ReadonlySet<Action>>> = {
  FUNCIONARIO: new Set(FUNCIONARIO),
  SUPERIOR: new Set(SUPERIOR),
  ADMIN: new Set(ADMIN),
};

/** `role` nulo (sem sessão) não pode nada: a intranet inteira exige login. */
export function can(role: Role | null | undefined, action: Action): boolean {
  if (!role) return false;
  return PERMISSIONS[role].has(action);
}

export function actionsFor(role: Role): Action[] {
  return [...PERMISSIONS[role]];
}
