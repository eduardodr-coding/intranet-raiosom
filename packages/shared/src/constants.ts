export const TIMEZONE = 'America/Sao_Paulo';

/**
 * Limites de negócio. Os de retenção têm valor padrão aqui, mas a API lê
 * POST_MAX_TTL_MONTHS e CHAT_RETENTION_DAYS do ambiente e manda para o front.
 */
export const LIMITS = {
  PASSWORD_MIN_LENGTH: 10,
  /** Publicações duram no máximo 1 semestre. O .env pode reduzir, nunca passar disso. */
  POST_MAX_TTL_MONTHS: 6,
  /** Banners continuam com o limite em dias. */
  BANNER_MAX_TTL_DAYS: 90,
  CHAT_RETENTION_DAYS: 180,
  AUDIT_RETENTION_DAYS: 365,
  POST_MAX_LENGTH: 5000,
  POST_MAX_IMAGES: 6,
  POST_IMAGE_MAX_BYTES: 5 * 1024 * 1024,
  POST_MAX_MENTIONS: 12,
  COMMENT_MAX_LENGTH: 2000,
  MESSAGE_MAX_LENGTH: 4000,
  FEED_PAGE_SIZE: 10,
  CHAT_PAGE_SIZE: 50,
  CHAT_ATTACHMENT_MAX_BYTES: 25 * 1024 * 1024,
  CHAT_ATTACHMENT_MAX_FILES: 10,
  GROUP_MAX_MEMBERS: 300,
} as const;

export const POST_IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp'] as const;

/**
 * Tipos aceitos no chat. A API valida pelos magic bytes (lib file-type), nunca
 * pela extensão ou pelo Content-Type do cliente. HEIC é convertido para JPEG.
 */
export const CHAT_ATTACHMENT_MIME = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
] as const;
export type ChatAttachmentMime = (typeof CHAT_ATTACHMENT_MIME)[number];

/**
 * Setores oficiais da clínica (a mesma lista do portal de chamados), em ordem alfabética.
 * Só estes aparecem para escolher; setores antigos que ainda estejam ligados a ramais continuam
 * no banco só para o ramal mostrar o nome de sempre.
 */
export const SETORES_OFICIAIS = [
  'Agendamento',
  'Compras',
  'Digitação',
  'Diretoria',
  'Enfermagem',
  'Entrega de Exames',
  'Faturamento',
  'Jurídico',
  'Qualidade',
  'Radiologia',
  'Recepção',
  'RH',
  'Segurança do Trabalho',
  'Tecnologia da Informação',
] as const;
