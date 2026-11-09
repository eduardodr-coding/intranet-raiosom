import { describe, expect, it } from 'vitest';
import { ROLES, type Role } from './enums.js';
import { ACTIONS, type Action, can } from './permissions.js';

/**
 * Contrato explícito: perfil mínimo exigido por ação. Se alguém mexer na matriz
 * sem atualizar esta tabela, o teste quebra. Mudança de permissão é mudança de contrato.
 */
const PERFIL_MINIMO: Record<Action, Role> = {
  'post:react': 'FUNCIONARIO',
  'comment:create': 'FUNCIONARIO',
  'comment:update:own': 'FUNCIONARIO',
  'comment:delete:own': 'FUNCIONARIO',
  'chat:use': 'FUNCIONARIO',
  'profile:update:own': 'FUNCIONARIO',
  'post:create': 'SUPERIOR',
  'post:update:any': 'SUPERIOR',
  'post:delete:any': 'SUPERIOR',
  'comment:moderate': 'SUPERIOR',
  'banner:write': 'SUPERIOR',
  'directory:write': 'SUPERIOR',
  'links:write': 'SUPERIOR',
  'contato:own': 'FUNCIONARIO',
  'chat:group:create': 'SUPERIOR',
  'chat:group:manage': 'SUPERIOR',
  'chat:report': 'SUPERIOR',
  'equipe:write': 'SUPERIOR',
  'user:read': 'ADMIN',
  'user:create': 'ADMIN',
  'user:update': 'ADMIN',
  'user:disable': 'ADMIN',
  'user:role:change': 'ADMIN',
  'user:password:reset': 'ADMIN',
  'user:anonymize': 'ADMIN',
  'audit:read': 'ADMIN',
};

const NIVEL: Record<Role, number> = { FUNCIONARIO: 0, SUPERIOR: 1, ADMIN: 2 };

describe('matriz de permissões', () => {
  it('a tabela do teste cobre todas as ações', () => {
    expect(Object.keys(PERFIL_MINIMO).sort()).toEqual([...ACTIONS].sort());
  });

  for (const role of ROLES) {
    for (const action of ACTIONS) {
      const esperado = NIVEL[role] >= NIVEL[PERFIL_MINIMO[action]];
      it(`${role} ${esperado ? 'pode' : 'não pode'} ${action}`, () => {
        expect(can(role, action)).toBe(esperado);
      });
    }
  }

  it('visitante sem login não pode nada', () => {
    for (const action of ACTIONS) {
      expect(can(null, action)).toBe(false);
      expect(can(undefined, action)).toBe(false);
    }
  });

  it('critério de aceite: funcionário não cria post nem grupo', () => {
    expect(can('FUNCIONARIO', 'post:create')).toBe(false);
    expect(can('FUNCIONARIO', 'chat:group:create')).toBe(false);
  });
});
