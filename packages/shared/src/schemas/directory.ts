import { z } from 'zod';
import { caminhoInterno } from '../caminho.js';
import { LIMITS } from '../constants.js';
import { CONSELHOS, CONVENIO_STATUS, EXTERNAL_LINK_KEYS, UNIDADES } from '../enums.js';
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
  /** Vazio = convênio sem link (o botão "Autorize aqui" não aparece). */
  linkAutorizacao: z
    .string()
    .trim()
    .max(500, 'Use no máximo 500 caracteres')
    .refine(
      (v) => v === '' || /^https?:\/\/\S+$/i.test(v),
      'Use um endereço completo começando com http:// ou https://',
    )
    .default(''),
});
export type ConvenioInput = z.infer<typeof convenioSchema>;

export const medicoSchema = z.object({
  nome: z.string().trim().min(3, 'Informe o nome do médico').max(120),
  conselho: z.enum(CONSELHOS, 'Escolha CRM ou CRO'),
  crm: z.string().trim().min(1, 'Informe o número do conselho').max(30),
  especialidade: z.string().trim().min(2, 'Informe a especialidade').max(80),
  unidades: z.array(z.enum(UNIDADES)).min(1, 'Escolha ao menos uma unidade'),
  ativo: z.boolean().default(true),
});
export type MedicoInput = z.infer<typeof medicoSchema>;

export const equipeMembroSchema = z.object({
  nome: z.string().trim().min(3, 'Informe o nome').max(120),
  funcao: z.string().trim().min(2, 'Informe a função na equipe').max(80),
  setor: opcional(80),
  ativo: z.boolean().default(true),
});
export type EquipeMembroInput = z.infer<typeof equipeMembroSchema>;

/** Um ramal é um posto ou uma pessoa; o setor é opcional (Portaria, Telefonia... não têm). */
export const ramalSchema = z.object({
  descricao: z.string().trim().min(2, 'Informe a descrição do ramal').max(120),
  /** "0+4001" é um número válido, igual à planilha da TI. */
  numero: z
    .string()
    .trim()
    .regex(/^(\d\+)?\d{2,6}$/, 'Use de 2 a 6 dígitos (ex.: 131 ou 0+4001)'),
  /** Andar ou prédio: agrupa a página Ramais. */
  local: opcional(40),
  unidade: z.enum(UNIDADES, 'Escolha a unidade'),
  setorId: z.uuid().nullable().optional(),
  observacao: opcional(200),
  destaque: z.boolean().default(false),
  ordem: z.number().int().min(0).default(0),
});
export type RamalInput = z.infer<typeof ramalSchema>;

export const celularSchema = z.object({
  descricao: z.string().trim().min(2, 'Informe a descrição do celular').max(80),
  numero: telefone,
  unidade: z.enum(UNIDADES).nullable().optional(),
  destaque: z.boolean().default(false),
  ordem: z.number().int().min(0).default(0),
});
export type CelularInput = z.infer<typeof celularSchema>;

const dataHora = (mensagem: string) =>
  z.coerce.date(mensagem).refine((d) => !Number.isNaN(d.getTime()), mensagem);

export const sobreavisoSchema = z
  .object({
    userId: z.uuid('Escolha a pessoa'),
    rotulo: opcional(60),
    telefone,
    inicio: dataHora('Informe o início'),
    fim: dataHora('Informe o fim'),
    observacao: opcional(300),
    ordem: z.number().int().min(0).default(0),
  })
  .refine((d) => d.fim > d.inicio, {
    path: ['fim'],
    message: 'O fim precisa ser depois do início',
  });
export type SobreavisoInput = z.infer<typeof sobreavisoSchema>;

interface Periodo {
  id?: string;
  inicio: Date | string;
  fim: Date | string;
}

/**
 * A escala não admite dois períodos ao mesmo tempo. Devolve o primeiro período cadastrado que
 * se sobrepõe ao novo (ignorando ele mesmo, na edição). Encostar é permitido: um termina às
 * 08:00 e o outro começa às 08:00.
 */
export function sobreavisoConflito<P extends Periodo>(
  novo: Periodo,
  existentes: readonly P[],
): P | null {
  const ini = new Date(novo.inicio).getTime();
  const fim = new Date(novo.fim).getTime();
  return (
    existentes.find(
      (p) =>
        p.id !== novo.id && new Date(p.inicio).getTime() < fim && ini < new Date(p.fim).getTime(),
    ) ?? null
  );
}

export const externalLinkSchema = z.object({
  chave: z.enum(EXTERNAL_LINK_KEYS),
  titulo: z.string().trim().min(2).max(60),
  descricao: opcional(200),
  /** Vazio = sistema ainda sem endereço (o atalho aparece desativado). */
  url: z.union([
    z.url({
      protocol: /^https?$/,
      error: 'Use um endereço completo começando com http:// ou https://',
    }),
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
  titulo: z.string().trim().min(3, 'Informe o título do evento').max(120),
  local: opcional(80),
  dataHora: dataHora('Informe a data e a hora'),
});
export type EventoInput = z.infer<typeof eventoSchema>;

/** Link do banner: rota interna ("/convenios") ou URL http(s). */
const linkBanner = z
  .string()
  .trim()
  .refine(
    (v) => v === '' || caminhoInterno(v) !== null || /^https?:\/\//.test(v),
    'Link inválido: use uma rota da intranet (/convenios) ou um endereço http(s)',
  );

export function makeBannerSchema(maxTtlDays: number = LIMITS.BANNER_MAX_TTL_DAYS) {
  return z.object({
    titulo: z.string().trim().min(3, 'Informe o título do banner').max(90),
    subtitulo: opcional(160),
    rotulo: opcional(24),
    ctaTexto: opcional(30),
    /** Descrição da imagem para leitores de tela; vazio = imagem decorativa. */
    imagemAlt: opcional(160),
    link: linkBanner.nullable().optional(),
    ordem: z.number().int().min(0).default(0),
    ativo: z.boolean().default(true),
    expiresAt: prazoSchema(
      (agora) => endOfDayInTz(addDays(agora, maxTtlDays)),
      `A publicação pode ficar visível por no máximo ${maxTtlDays} dias`,
    ),
  });
}
