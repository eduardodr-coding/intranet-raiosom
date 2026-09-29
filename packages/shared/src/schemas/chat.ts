import { z } from 'zod';
import { LIMITS } from '../constants.js';

export const sendMessageSchema = z
  .object({
    conversationId: z.uuid(),
    /** Id temporário gerado no cliente; garante que o reenvio após reconexão não duplica. */
    clientId: z.uuid(),
    conteudo: z.string().trim().max(LIMITS.MESSAGE_MAX_LENGTH).optional(),
    attachmentIds: z.array(z.uuid()).max(LIMITS.CHAT_ATTACHMENT_MAX_FILES).default([]),
  })
  .refine((d) => (d.conteudo?.length ?? 0) > 0 || d.attachmentIds.length > 0, {
    message: 'A mensagem está vazia',
  });
export type SendMessageInput = z.infer<typeof sendMessageSchema>;

export const editMessageSchema = z.object({
  conteudo: z.string().trim().min(1).max(LIMITS.MESSAGE_MAX_LENGTH),
});

export const historyQuerySchema = z.object({
  /** Cursor opaco no formato "<createdAt ISO>_<id>". */
  before: z.string().max(80).optional(),
  limit: z.coerce.number().int().min(1).max(LIMITS.CHAT_PAGE_SIZE).default(LIMITS.CHAT_PAGE_SIZE),
});

export const createGroupSchema = z
  .object({
    nome: z.string().trim().min(2).max(80),
    memberIds: z.array(z.uuid()).max(LIMITS.GROUP_MAX_MEMBERS).default([]),
    /** Atalho "adicionar setor inteiro". */
    setorIds: z.array(z.uuid()).max(50).default([]),
  })
  .refine((d) => d.memberIds.length + d.setorIds.length > 0, {
    message: 'Adicione ao menos um membro ou setor',
  });
export type CreateGroupInput = z.infer<typeof createGroupSchema>;

export const renameGroupSchema = z.object({ nome: z.string().trim().min(2).max(80) });

export const startDirectSchema = z.object({ userId: z.uuid() });
