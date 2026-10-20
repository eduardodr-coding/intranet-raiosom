import { caminhoInterno } from '@intranet/shared';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/features/auth/login-form';
import { getRamalTiPublico } from '@/lib/data';
import { isDemo } from '@/lib/demo';
import { getSession } from '@/lib/session';

export const metadata = { title: 'Entrar' };

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { next, motivo } = await searchParams;
  const destino = caminhoInterno(next) ?? '/';
  const sessao = await getSession();
  if (sessao) redirect(sessao.mustChangePassword ? '/trocar-senha' : destino);
  const ramalTi = await getRamalTiPublico();
  return (
    <LoginForm
      next={destino}
      demo={isDemo()}
      ramalTi={ramalTi}
      saiuPorInatividade={motivo === 'inatividade'}
    />
  );
}
