import { describe, expect, it } from 'vitest';
import { changePasswordSchema } from './auth.js';
import { sendMessageSchema } from './chat.js';
import { LIMITS } from '../constants.js';
import { auditQuerySchema } from './audit.js';
import {
  externalLinkSchema,
  makeBannerSchema,
  ramalSchema,
  sobreavisoConflito,
  sobreavisoSchema,
} from './directory.js';
import {
  clampPostTtlMonths,
  expiresAtSchema,
  makeCreatePostSchema,
  maxExpiresAt,
} from './posts.js';

const AGORA = new Date('2026-09-29T13:50:00Z');
const UUID = '0f8fad5b-d9cb-469f-a165-70867728950e';

describe('expiração de publicações', () => {
  const schema = expiresAtSchema(6, () => AGORA);
  const mensagem = (r: ReturnType<typeof schema.safeParse>) =>
    r.success ? null : r.error.issues[0]?.message;

  it('o padrão é 6 meses (1 semestre)', () => {
    expect(LIMITS.POST_MAX_TTL_MONTHS).toBe(6);
  });

  it('aceita até o fim do dia de hoje + 6 meses (horário de Brasília)', () => {
    const max = maxExpiresAt(6, AGORA);
    // 29/09/2026 + 6 meses = 29/03/2027, 23:59:59.999 em Brasília
    expect(max.toISOString()).toBe('2027-03-30T02:59:59.999Z');
    expect(schema.safeParse(max).success).toBe(true);
    const r = schema.safeParse(new Date(max.getTime() + 1));
    expect(mensagem(r)).toBe('A publicação pode ficar visível por no máximo 6 meses');
  });

  it('recusa 7 meses', () => {
    const seteMeses = maxExpiresAt(7, AGORA);
    expect(schema.safeParse(seteMeses).success).toBe(false);
  });

  it('fim do mês: 31/08 + 6 meses cai em 28/02', () => {
    const agosto = new Date('2026-08-31T15:00:00Z');
    expect(maxExpiresAt(6, agosto).toISOString()).toBe('2027-03-01T02:59:59.999Z');
  });

  it('ano bissexto: 31/08/2027 + 6 meses cai em 29/02/2028', () => {
    const agosto = new Date('2027-08-31T15:00:00Z');
    expect(maxExpiresAt(6, agosto).toISOString()).toBe('2028-03-01T02:59:59.999Z');
  });

  it('usa o dia de Brasília, não o de UTC (23h de 31/08 ainda é 31/08)', () => {
    const noite = new Date('2026-09-01T02:00:00Z'); // 31/08 23:00 em Brasília
    expect(maxExpiresAt(6, noite).toISOString()).toBe('2027-03-01T02:59:59.999Z');
  });

  it('rejeita data no passado', () => {
    expect(schema.safeParse(new Date(AGORA.getTime() - 1000)).success).toBe(false);
  });

  it('o schema do post usa o limite recebido', () => {
    const post = makeCreatePostSchema(1);
    const r = post.safeParse({
      categoria: 'COMUNICADO',
      conteudo: 'Teste',
      expiresAt: new Date(Date.now() + 45 * 86_400_000),
    });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe('A publicação pode ficar visível por no máximo 1 mês');
  });

  it('o .env pode reduzir o limite, nunca passar de 6 meses', () => {
    expect(clampPostTtlMonths(3)).toBe(3);
    expect(clampPostTtlMonths(12)).toBe(6);
    expect(clampPostTtlMonths(0)).toBe(1);
    expect(clampPostTtlMonths(Number.NaN)).toBe(6);
  });
});

describe('expiração de banners (continua em dias)', () => {
  const base = { titulo: 'Campanha de vacinação' };

  it('mantém o limite de 90 dias', () => {
    expect(LIMITS.BANNER_MAX_TTL_DAYS).toBe(90);
    const limite = new Date(Date.now() + 89 * 86_400_000);
    const longe = new Date(Date.now() + 120 * 86_400_000);
    expect(makeBannerSchema().safeParse({ ...base, expiresAt: limite }).success).toBe(true);
    expect(makeBannerSchema().safeParse({ ...base, expiresAt: longe }).success).toBe(false);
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

  it('aceita https:// e http:// (sistemas da rede interna sem certificado)', () => {
    expect(url('https://raiosom.com.br/portal_treinamento/index.html').success).toBe(true);
    expect(url('http://raiosom.com.br/chamados/').success).toBe(true);
  });

  it('aceita vazio (sistema ainda sem endereço)', () => {
    expect(url('').success).toBe(true);
  });

  it.each(['raiosom.com.br', 'javascript:alert(1)', 'ftp://x.y'])('recusa %s', (u) => {
    const r = url(u);
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toMatch(/https:\/\//);
  });
});

describe('ramal (painel Ramais)', () => {
  const base = { descricao: 'Agendamento - Guichê 8', unidade: 'GRAVATAI' } as const;

  it.each(['131', '0+4001', '12', '123456'])('aceita o número %s', (numero) => {
    expect(ramalSchema.safeParse({ ...base, numero }).success).toBe(true);
  });

  it.each(['1', '1234567', '0+', '40-01', 'abc'])('recusa o número %s', (numero) => {
    expect(ramalSchema.safeParse({ ...base, numero }).success).toBe(false);
  });

  it('setor e local são opcionais; vazio vira null', () => {
    const r = ramalSchema.parse({ ...base, numero: '159', local: '', setorId: null });
    expect(r.local).toBeNull();
    expect(r.setorId).toBeNull();
    expect(r.destaque).toBe(false);
  });

  it('exige descrição e unidade', () => {
    const r = ramalSchema.safeParse({ numero: '131', descricao: '' });
    expect(r.error?.issues.map((i) => i.path[0])).toEqual(['descricao', 'unidade']);
  });
});

describe('sobreaviso', () => {
  const p = (id: string, inicio: string, fim: string) => ({ id, inicio, fim });
  const escala = [
    p('a', '2026-10-05T11:00:00Z', '2026-10-12T11:00:00Z'),
    p('b', '2026-10-12T11:00:00Z', '2026-10-19T11:00:00Z'),
  ];

  it('o fim precisa ser depois do início', () => {
    const r = sobreavisoSchema.safeParse({
      userId: UUID,
      telefone: '(51) 99999-0000',
      inicio: '2026-10-10T08:00',
      fim: '2026-10-10T08:00',
    });
    expect(r.error?.issues[0]?.message).toBe('O fim precisa ser depois do início');
  });

  it('recusa período que cruza outro', () => {
    expect(
      sobreavisoConflito(p('n', '2026-10-11T11:00:00Z', '2026-10-13T11:00:00Z'), escala)?.id,
    ).toBe('a');
  });

  it('aceita período que só encosta no anterior', () => {
    expect(
      sobreavisoConflito(p('n', '2026-10-19T11:00:00Z', '2026-10-26T11:00:00Z'), escala),
    ).toBeNull();
  });

  it('na edição ignora o próprio período', () => {
    expect(
      sobreavisoConflito(p('a', '2026-10-05T11:00:00Z', '2026-10-12T11:00:00Z'), escala),
    ).toBeNull();
  });
});

describe('filtros da auditoria', () => {
  it('aceita vazio', () => {
    expect(auditQuerySchema.safeParse({ actorId: '', acao: '', de: '', ate: '' }).success).toBe(
      true,
    );
  });

  it('recusa período invertido', () => {
    const r = auditQuerySchema.safeParse({ de: '2026-10-05', ate: '2026-10-01' });
    expect(r.error?.issues[0]?.path).toEqual(['ate']);
  });

  it('recusa ação desconhecida', () => {
    expect(auditQuerySchema.safeParse({ acao: 'APAGAR_TUDO' }).success).toBe(false);
  });
});
