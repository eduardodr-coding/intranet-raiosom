import { describe, expect, it } from 'vitest';
import { loadEnv } from './env.js';

const SEGREDO = 'Zk3pQ9vL2xW7mN4bR8tY1cH5jF6gD0sA-uE_oI3yT9wP2qK';
const base = {
  NODE_ENV: 'production',
  WEB_ORIGIN: 'http://intranet.raiosom.com',
  ALLOWED_CIDRS: '192.168.1.0/24',
  DATABASE_URL: 'postgresql://intranet:Xv7!kQ29mLw3Rz@db:5432/intranet',
  SESSION_SECRET: SEGREDO,
};

describe('loadEnv', () => {
  it('aceita uma configuração com segredos de verdade', () => {
    const env = loadEnv(base);
    expect(env.SESSION_IDLE_MINUTES).toBe(30);
    expect(env.SESSION_MAX_HOURS).toBe(12);
    expect(env.API_HOST).toBe('127.0.0.1');
  });

  it('exige NODE_ENV (não vira development por engano)', () => {
    const { NODE_ENV: _, ...semNodeEnv } = base;
    expect(() => loadEnv(semNodeEnv)).toThrow(/NODE_ENV/);
  });

  it.each([
    'troque-por-um-valor-aleatorio-com-pelo-menos-32-caracteres',
    'curto',
    `${'a'.repeat(30)}-changeme-${'b'.repeat(10)}`,
  ])('recusa SESSION_SECRET fraco ou de exemplo: %s', (v) => {
    expect(() => loadEnv({ ...base, SESSION_SECRET: v })).toThrow(/SESSION_SECRET/);
  });

  it.each([
    'postgresql://intranet:troque-esta-senha@db:5432/intranet',
    'postgresql://intranet:@db:5432/intranet',
    'postgresql://intranet@db:5432/intranet',
    'postgresql://intranet:curta@db:5432/intranet',
    'isto-nao-e-uma-url',
  ])('recusa DATABASE_URL sem senha própria: %s', (v) => {
    expect(() => loadEnv({ ...base, DATABASE_URL: v })).toThrow(/DATABASE_URL/);
  });

  it('não deixa afrouxar a sessão além dos tetos', () => {
    expect(() => loadEnv({ ...base, SESSION_MAX_HOURS: '48' })).toThrow();
    expect(() => loadEnv({ ...base, SESSION_IDLE_MINUTES: '600' })).toThrow();
  });
});
