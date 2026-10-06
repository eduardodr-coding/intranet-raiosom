import { redirect } from 'next/navigation';
import { LoginForm } from '@/features/auth/login-form';
import { getRamais } from '@/lib/data';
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
  // Primeiro ramal do setor TI na ordem da planilha (o mesmo da página Serviços).
  const ramalTi = (await getRamais()).find((r) => r.setor === 'Tecnologia da Informação')?.numero;
  return <LoginForm next={destino} demo={isDemo()} ramalTi={ramalTi} />;
}
