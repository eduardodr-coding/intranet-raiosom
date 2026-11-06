import { MeusContatosPagina } from '@/features/paginas/meus-contatos';
import { getCelulares, getMeusSobreavisos } from '@/lib/data';
import { requirePermission } from '@/lib/session';

export const metadata = { title: 'Meus contatos' };

export default async function Pagina() {
  const eu = await requirePermission('contato:own', '/meus-contatos');
  const [sobreavisos, celulares] = await Promise.all([getMeusSobreavisos(eu.id), getCelulares()]);
  return <MeusContatosPagina euId={eu.id} sobreavisos={sobreavisos} celulares={celulares} />;
}
