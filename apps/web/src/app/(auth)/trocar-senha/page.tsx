import { ChangePasswordForm } from '@/features/auth/change-password-form';
import { requireSession } from '@/lib/session';

export const metadata = { title: 'Trocar senha' };

export default async function TrocarSenha() {
  const user = await requireSession('/trocar-senha');
  return <ChangePasswordForm obrigatoria={user.mustChangePassword} />;
}
