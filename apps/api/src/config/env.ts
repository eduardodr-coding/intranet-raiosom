import { LIMITS } from '@intranet/shared';
import { isIP } from 'node:net';
import { z } from 'zod';

const cidr = z.string().refine((v) => {
  const [addr, prefixo] = v.split('/');
  const tipo = isIP(addr ?? '');
  if (!tipo) return false;
  if (prefixo === undefined) return true;
  const n = Number(prefixo);
  return Number.isInteger(n) && n >= 0 && n <= (tipo === 4 ? 32 : 128);
}, 'CIDR inválido');

const listaCidr = z
  .string()
  .transform((s) =>
    s
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean),
  )
  .pipe(z.array(cidr).min(1));

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().default(3001),
  WEB_ORIGIN: z.url(),
  ALLOWED_CIDRS: listaCidr,
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(1),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),

  DATABASE_URL: z.string().min(1),
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET precisa ter 32+ caracteres'),
  SESSION_IDLE_HOURS: z.coerce.number().int().min(1).default(12),
  SESSION_REMEMBER_DAYS: z.coerce.number().int().min(1).default(7),

  // Usados a partir da Fase 2 (sessão/rate limit) e Fases 4-5 (arquivos). Opcionais até lá.
  REDIS_URL: z.string().optional(),
  S3_ENDPOINT: z.string().optional(),
  S3_REGION: z.string().default('garage'),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  S3_BUCKET_CHAT: z.string().default('intranet-chat'),
  S3_BUCKET_POSTS: z.string().default('intranet-posts'),

  POST_MAX_TTL_MONTHS: z.coerce
    .number()
    .int()
    .min(1)
    .max(LIMITS.POST_MAX_TTL_MONTHS)
    .default(LIMITS.POST_MAX_TTL_MONTHS),
  CHAT_RETENTION_DAYS: z.coerce.number().int().min(1).max(3650).default(LIMITS.CHAT_RETENTION_DAYS),
  CHAT_ATTACHMENT_MAX_MB: z.coerce.number().int().min(1).max(200).default(25),
  CHAT_ATTACHMENT_MAX_FILES: z.coerce.number().int().min(1).max(50).default(10),
});

export type Env = z.infer<typeof envSchema>;

/** Token de injeção do ambiente validado. */
export const ENV = Symbol('ENV');

export function loadEnv(fonte: NodeJS.ProcessEnv = process.env): Env {
  const r = envSchema.safeParse(fonte);
  if (!r.success) {
    throw new Error(`Variáveis de ambiente inválidas:\n${z.prettifyError(r.error)}`);
  }
  return r.data;
}
