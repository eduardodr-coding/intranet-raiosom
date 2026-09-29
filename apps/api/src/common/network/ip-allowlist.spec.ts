import { describe, expect, it } from 'vitest';
import { createIpMatcher } from './ip-allowlist.js';

describe('createIpMatcher', () => {
  const permitido = createIpMatcher(['192.168.1.0/24', '127.0.0.1/32', '::1/128']);

  it.each([
    ['192.168.1.1', true],
    ['192.168.1.254', true],
    ['::ffff:192.168.1.30', true],
    ['127.0.0.1', true],
    ['::1', true],
    ['192.168.2.10', false],
    ['10.0.0.5', false],
    ['172.17.0.1', false],
    ['8.8.8.8', false],
    ['::ffff:8.8.8.8', false],
    ['2001:db8::1', false],
    ['', false],
    [undefined, false],
    ['não-é-ip', false],
  ])('%s -> %s', (ip, esperado) => {
    expect(permitido(ip)).toBe(esperado);
  });
});
