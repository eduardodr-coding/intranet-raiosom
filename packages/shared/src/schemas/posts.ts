import { z } from 'zod';
import { LIMITS } from '../constants.js';
import { POST_CATEGORIAS, REACTION_TIPOS } from '../enums.js';
import { addDays, endOfDayInTz } from '../format.js';

/**
 * Data máxima de expiração: fim do dia (horário de Brasília) de hoje + N dias.
 * Assim o composer pode oferecer "até DD/MM" sem estourar por horas.
 */
export function maxExpiresAt(maxTtlDays: number, agora: Date = new Date()): Date {
  return endOfDayInTz(addDays(agora, maxTtlDays));
}

/** Valida expiração contra o limite configurado (POST_MAX_TTL_DAYS). */
export function expiresAtSchema(maxTtlDays: number, agora: () => Date = () => new Date()) {
  return z.coerce.date().superRefine((valor, ctx) => {
    const now = agora();
    if (valor.getTime() <= now.getTime()) {
      ctx.addIssue({ code: 'custom', message: 'A data de expiração precisa ser no futuro' });
    }
    if (valor.getTime() > maxExpiresAt(maxTtlDays, now).getTime()) {
      ctx.addIssue({
        code: 'custom',
        message: `A publicação pode ficar visível por no máximo ${maxTtlDays} dias`,
      });
    }
  });
}

export function makeCreatePostSchema(maxTtlDays: number = LIMITS.POST_MAX_TTL_DAYS) {
  return z.object({
    categoria: z.enum(POST_CATEGORIAS),
    conteudo: z
      .string()
      .trim()
      .min(1, 'Escreva o conteúdo da publicação')
      .max(LIMITS.POST_MAX_LENGTH),
    expiresAt: expiresAtSchema(maxTtlDays),
    /** Publicar em nome do setor do autor (ex.: "Equipe de TI"). */
    setorAutorId: z.uuid().nullable().optional(),
    mencoes: z.array(z.uuid()).max(LIMITS.POST_MAX_MENTIONS).default([]),
  });
}
export type CreatePostInput = z.infer<ReturnType<typeof makeCreatePostSchema>>;

export const commentSchema = z.object({
  conteudo: z
    .string()
    .trim()
    .min(1, 'Escreva um comentário')
    .max(LIMITS.COMMENT_MAX_LENGTH),
});

export const reactionSchema = z.object({ tipo: z.enum(REACTION_TIPOS) });

export const feedQuerySchema = z.object({
  categoria: z.enum(POST_CATEGORIAS).optional(),
  cursor: z.string().max(200).optional(),
});
