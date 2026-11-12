import { z } from 'zod';
import { LIMITS } from '../constants.js';
import { POST_CATEGORIAS, REACTION_TIPOS } from '../enums.js';
import { addMonthsInTz, endOfDayInTz } from '../format.js';
import { RICO_HTML_MAX, textoDoRico } from '../texto-rico.js';

/** Limite efetivo em meses: o .env pode reduzir, nunca passar de LIMITS.POST_MAX_TTL_MONTHS. */
export function clampPostTtlMonths(meses: number): number {
  if (!Number.isFinite(meses)) return LIMITS.POST_MAX_TTL_MONTHS;
  return Math.min(LIMITS.POST_MAX_TTL_MONTHS, Math.max(1, Math.trunc(meses)));
}

/**
 * Data máxima de expiração: fim do dia (horário de Brasília) de hoje + N meses de calendário.
 * Assim o composer pode oferecer "até DD/MM" sem estourar por horas.
 */
export function maxExpiresAt(maxTtlMonths: number, agora: Date = new Date()): Date {
  return endOfDayInTz(addMonthsInTz(agora, maxTtlMonths));
}

export const formatMeses = (n: number) => (n === 1 ? '1 mês' : `${n} meses`);

/**
 * Expiração no futuro e até `limite(agora)`. Base dos schemas de publicação e de banner,
 * que têm limites diferentes.
 */
export function prazoSchema(
  limite: (agora: Date) => Date,
  mensagem: string,
  agora: () => Date = () => new Date(),
) {
  return z.coerce.date().superRefine((valor, ctx) => {
    const now = agora();
    if (valor.getTime() <= now.getTime()) {
      ctx.addIssue({ code: 'custom', message: 'A data de expiração precisa ser no futuro' });
    }
    if (valor.getTime() > limite(now).getTime()) {
      ctx.addIssue({ code: 'custom', message: mensagem });
    }
  });
}

/** Valida expiração contra o limite configurado (POST_MAX_TTL_MONTHS). */
export function expiresAtSchema(maxTtlMonths: number, agora: () => Date = () => new Date()) {
  return prazoSchema(
    (now) => maxExpiresAt(maxTtlMonths, now),
    `A publicação pode ficar visível por no máximo ${formatMeses(maxTtlMonths)}`,
    agora,
  );
}

export function makeCreatePostSchema(maxTtlMonths: number = LIMITS.POST_MAX_TTL_MONTHS) {
  return z.object({
    categoria: z.enum(POST_CATEGORIAS),
    conteudo: z
      .string()
      .trim()
      .min(1, 'Escreva o conteúdo da publicação')
      .max(RICO_HTML_MAX, 'O texto está grande demais')
      .refine((v) => textoDoRico(v).length > 0, 'Escreva o conteúdo da publicação')
      .refine(
        (v) => textoDoRico(v).length <= LIMITS.POST_MAX_LENGTH,
        `Use no máximo ${LIMITS.POST_MAX_LENGTH} caracteres`,
      ),
    expiresAt: expiresAtSchema(maxTtlMonths),
    /** Publicar em nome do setor do autor (ex.: "Equipe de TI"). */
    setorAutorId: z.uuid().nullable().optional(),
    mencoes: z.array(z.uuid()).max(LIMITS.POST_MAX_MENTIONS).default([]),
  });
}
export type CreatePostInput = z.infer<ReturnType<typeof makeCreatePostSchema>>;

export const commentSchema = z.object({
  conteudo: z.string().trim().min(1, 'Escreva um comentário').max(LIMITS.COMMENT_MAX_LENGTH),
});

export const reactionSchema = z.object({ tipo: z.enum(REACTION_TIPOS) });

export const feedQuerySchema = z.object({
  categoria: z.enum(POST_CATEGORIAS).optional(),
  cursor: z.string().max(200).optional(),
});
