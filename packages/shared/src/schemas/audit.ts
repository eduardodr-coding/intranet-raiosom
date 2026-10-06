import { z } from 'zod';
import { AUDIT_ACOES } from '../enums.js';

const dia = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida')
  .optional()
  .or(z.literal('').transform(() => undefined));

/** Filtros da tela de auditoria: pessoa, ação e período (dias no horário de Brasília). */
export const auditQuerySchema = z
  .object({
    actorId: z
      .uuid()
      .optional()
      .or(z.literal('').transform(() => undefined)),
    acao: z
      .enum(AUDIT_ACOES)
      .optional()
      .or(z.literal('').transform(() => undefined)),
    de: dia,
    ate: dia,
    cursor: z.string().max(200).optional(),
  })
  .refine((f) => !f.de || !f.ate || f.de <= f.ate, {
    path: ['ate'],
    message: 'O fim do período precisa ser depois do início',
  });
export type AuditQuery = z.infer<typeof auditQuerySchema>;
