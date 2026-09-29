import { redirect } from 'next/navigation';
import { LoginForm } from '@/features/auth/login-form';
import { isDemo } from '@/lib/demo';
import { getSession } from '@/lib/session';

export const metadata = { title: 'Entrar' };

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const next = (await searchParams).next;
  const destino =
    typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') ? next : '/';
  if (await getSession()) redirect(destino);
  return <LoginForm next={destino} demo={isDemo()} />;
}
