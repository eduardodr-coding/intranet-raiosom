import { can } from '@intranet/shared';
import { ConveniosPagina, parseStatus } from '@/features/paginas/convenios';
import { getConvenios } from '@/lib/data';
import { getSession } from '@/lib/session';
import { textoParam } from '@/lib/url';

export const metadata = { title: 'Convênios' };

export default async function Convenios({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const status = parseStatus(sp.status);
  const q = textoParam(sp.q);
  const [user, convenios] = await Promise.all([getSession(), getConvenios({ status, q })]);
  return (
    <ConveniosPagina
      convenios={convenios}
      status={status}
      q={q}
      podeCadastrar={can(user?.role, 'directory:write')}
    />
  );
}
