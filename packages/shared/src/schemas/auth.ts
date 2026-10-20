import { z } from 'zod';
import { LIMITS } from '../constants.js';

export const passwordPolicy = z
  .string()
  .min(
    LIMITS.PASSWORD_MIN_LENGTH,
    `A senha precisa ter pelo menos ${LIMITS.PASSWORD_MIN_LENGTH} caracteres`,
  )
  .max(256, 'Senha longa demais');

export const loginSchema = z.object({
  username: z.string().trim().toLowerCase().min(1, 'Informe o usuário').max(64),
  password: z.string().min(1, 'Informe a senha').max(256),
  // Sem "lembrar de mim": nos PCs compartilhados a sessão termina ao fechar o navegador.
});
export type LoginInput = z.infer<typeof loginSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Informe a senha atual'),
    newPassword: passwordPolicy,
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'As senhas não conferem',
  })
  .refine((d) => d.newPassword !== d.currentPassword, {
    path: ['newPassword'],
    message: 'A nova senha precisa ser diferente da atual',
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
