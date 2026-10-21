import { BuscaPagina } from '@/features/paginas/busca';
import { buscar } from '@/lib/data';
import { getSession } from '@/lib/session';
import { textoParam } from '@/lib/url';

export const metadata = { title: 'Busca' };

export default async function Busca({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const q = textoParam((await searchParams).q) ?? '';
  const user = await getSession();
  const r = await buscar(q, user?.username ?? null);
  return <BuscaPagina q={q} r={r} logado={!!user} />;
}
