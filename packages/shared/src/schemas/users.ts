import { z } from 'zod';
import { ROLES, THEME_PREFS } from '../enums.js';

const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional();

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._-]{3,64}$/, 'Use de 3 a 64 caracteres: letras minúsculas, números, . _ ou -');

/** Senha provisória: 6 números gerados pelo servidor. A pessoa a troca no primeiro acesso por uma de 10+. */
export const senhaTemporariaSchema = z
  .string()
  .min(6, 'A senha provisória precisa ter pelo menos 6 caracteres')
  .max(256, 'Senha longa demais');

export const createUserSchema = z.object({
  nome: z.string().trim().min(3, 'Informe o nome completo').max(120),
  username: usernameSchema,
  email: z.email('E-mail inválido').nullable().optional(),
  role: z.enum(ROLES),
  setorId: z.uuid().nullable().optional(),
  cargo: textoOpcional(80),
  telefoneInterno: textoOpcional(30),
  senhaTemporaria: senhaTemporariaSchema,
});
export type CreateUserInput = z.infer<typeof createUserSchema>;

export const updateUserSchema = createUserSchema
  .omit({ username: true, senhaTemporaria: true, role: true })
  .partial();
export type UpdateUserInput = z.infer<typeof updateUserSchema>;

export const changeRoleSchema = z.object({ role: z.enum(ROLES) });

export const resetPasswordSchema = z.object({ senhaTemporaria: senhaTemporariaSchema });

export const updateThemeSchema = z.object({ themePref: z.enum(THEME_PREFS) });
