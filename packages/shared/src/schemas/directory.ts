import { z } from 'zod';
import { LIMITS } from '../constants.js';
import { CONVENIO_STATUS, DIAS_SEMANA, EXTERNAL_LINK_KEYS, UNIDADES } from '../enums.js';
import { addDays, endOfDayInTz } from '../format.js';
import { prazoSchema } from './posts.js';

const opcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional();

const telefone = z
  .string()
  .trim()
  .regex(/^[\d\s()+-]{8,20}$/, 'Telefone inválido');

export const convenioSchema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome do convênio').max(120),
  status: z.enum(CONVENIO_STATUS),
  examesCobertos: z.string().trim().min(1, 'Informe os exames cobertos').max(300),
  regraAutorizacao: z.string().trim().min(1, 'Informe a regra de autorização').max(300),
  observacoes: opcional(1000),
});
export type ConvenioInput = z.infer<typeof convenioSchema>;

export const medicoSchema = z.object({
  nome: z.string().trim().min(3, 'Informe o nome do médico').max(120),
  crm: z.string().trim().min(3, 'Informe o CRM').max(30),
  especialidade: z.string().trim().min(2, 'Informe a especialidade').max(80),
  unidades: z.array(z.enum(UNIDADES)).min(1, 'Escolha ao menos uma unidade'),
  diasAtendimento: z.array(z.enum(DIAS_SEMANA)).min(1, 'Escolha ao menos um dia'),
  ativo: z.boolean().default(true),
});
export type MedicoInput = z.infer<typeof medicoSchema>;

export const ramalSchema = z.object({
  setorId: z.uuid(),
  numero: z
    .string()
    .trim()
    .regex(/^\d{2,6}$/, 'Ramal deve ter de 2 a 6 dígitos'),
  unidade: z.enum(UNIDADES),
  observacao: opcional(200),
  destaque: z.boolean().default(false),
  ordem: z.number().int().min(0).default(0),
});
export type RamalInput = z.infer<typeof ramalSchema>;

export const celularSchema = z.object({
  descricao: z.string().trim().min(2).max(80),
  numero: telefone,
  unidade: z.enum(UNIDADES).nullable().optional(),
  destaque: z.boolean().default(false),
  ordem: z.number().int().min(0).default(0),
});
export type CelularInput = z.infer<typeof celularSchema>;

export const sobreavisoSchema = z
  .object({
    userId: z.uuid(),
    rotulo: opcional(60),
    telefone,
    inicio: z.coerce.date(),
    fim: z.coerce.date(),
    observacao: opcional(300),
    ordem: z.number().int().min(0).default(0),
  })
  .refine((d) => d.fim > d.inicio, {
    path: ['fim'],
    message: 'O fim precisa ser depois do início',
  });
export type SobreavisoInput = z.infer<typeof sobreavisoSchema>;

export const externalLinkSchema = z.object({
  chave: z.enum(EXTERNAL_LINK_KEYS),
  titulo: z.string().trim().min(2).max(60),
  descricao: opcional(200),
  /** Vazio = sistema ainda sem endereço (o atalho aparece desativado). */
  url: z.union([
    z.url({ protocol: /^https$/, error: 'Use um endereço completo começando com https://' }),
    z.literal(''),
  ]),
  icone: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{1,3}$/)
    .nullable()
    .optional(),
  ordem: z.number().int().min(0).default(0),
  noMenu: z.boolean().default(false),
});
export type ExternalLinkInput = z.infer<typeof externalLinkSchema>;

export const eventoSchema = z.object({
  titulo: z.string().trim().min(3).max(120),
  local: opcional(80),
  dataHora: z.coerce.date(),
});
export type EventoInput = z.infer<typeof eventoSchema>;

/** Link do banner: rota interna ("/convenios") ou URL http(s). */
const linkBanner = z
  .string()
  .trim()
  .refine((v) => v === '' || v.startsWith('/') || /^https?:\/\//.test(v), 'Link inválido');

export function makeBannerSchema(maxTtlDays: number = LIMITS.BANNER_MAX_TTL_DAYS) {
  return z.object({
    titulo: z.string().trim().min(3).max(90),
    subtitulo: opcional(160),
    rotulo: opcional(24),
    ctaTexto: opcional(30),
    link: linkBanner.nullable().optional(),
    ordem: z.number().int().min(0).default(0),
    ativo: z.boolean().default(true),
    expiresAt: prazoSchema(
      (agora) => endOfDayInTz(addDays(agora, maxTtlDays)),
      `A publicação pode ficar visível por no máximo ${maxTtlDays} dias`,
    ),
  });
}
