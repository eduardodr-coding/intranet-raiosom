import { describe, expect, it } from 'vitest';
import { changePasswordSchema } from './auth.js';
import { sendMessageSchema } from './chat.js';
import { externalLinkSchema } from './directory.js';
import { expiresAtSchema, makeCreatePostSchema, maxExpiresAt } from './posts.js';

const AGORA = new Date('2026-09-29T13:50:00Z');
const UUID = '0f8fad5b-d9cb-469f-a165-70867728950e';

describe('expiração de publicações', () => {
  const schema = expiresAtSchema(90, () => AGORA);

  it('aceita até o fim do dia de hoje + 90 dias (horário de Brasília)', () => {
    const max = maxExpiresAt(90, AGORA);
    expect(max.toISOString()).toBe('2026-12-29T02:59:59.999Z');
    expect(schema.safeParse(max).success).toBe(true);
    expect(schema.safeParse(new Date(max.getTime() + 1)).success).toBe(false);
  });

  it('rejeita data no passado', () => {
    expect(schema.safeParse(new Date(AGORA.getTime() - 1000)).success).toBe(false);
  });

  it('o schema do post usa o limite recebido', () => {
    const post = makeCreatePostSchema(30);
    const r = post.safeParse({
      categoria: 'COMUNICADO',
      conteudo: 'Teste',
      expiresAt: new Date(Date.now() + 60 * 86_400_000),
    });
    expect(r.success).toBe(false);
  });
});

describe('troca de senha', () => {
  it('exige 10 caracteres e confirmação igual', () => {
    const base = { currentPassword: 'senha-antiga-123' };
    expect(
      changePasswordSchema.safeParse({ ...base, newPassword: 'curta', confirmPassword: 'curta' })
        .success,
    ).toBe(false);
    expect(
      changePasswordSchema.safeParse({
        ...base,
        newPassword: 'nova-senha-segura',
        confirmPassword: 'outra-coisa-1234',
      }).success,
    ).toBe(false);
    expect(
      changePasswordSchema.safeParse({
        ...base,
        newPassword: 'nova-senha-segura',
        confirmPassword: 'nova-senha-segura',
      }).success,
    ).toBe(true);
  });
});

describe('mensagem do chat', () => {
  it('precisa de texto ou anexo', () => {
    expect(sendMessageSchema.safeParse({ conversationId: UUID, clientId: UUID }).success).toBe(
      false,
    );
    expect(
      sendMessageSchema.safeParse({ conversationId: UUID, clientId: UUID, conteudo: 'oi' }).success,
    ).toBe(true);
  });
});

describe('link externo (painel Serviços)', () => {
  const base = { chave: 'treinamentos', titulo: 'Portal de Treinamentos' } as const;
  const url = (u: string) => externalLinkSchema.safeParse({ ...base, url: u });

  it('aceita https://', () => {
    expect(url('https://raiosom.com.br/portal_treinamento/index.html').success).toBe(true);
  });

  it('aceita vazio (sistema ainda sem endereço)', () => {
    expect(url('').success).toBe(true);
  });

  it.each([
    'http://raiosom.com.br/chamados/',
    'raiosom.com.br',
    'javascript:alert(1)',
    'ftp://x.y',
  ])('recusa %s', (u) => {
    const r = url(u);
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toMatch(/https:\/\//);
  });
});
