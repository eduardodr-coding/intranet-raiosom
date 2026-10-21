import { can } from '@intranet/shared';
import { SECOES_ADMIN } from '@/features/admin/sections';
import { AdminInicioPagina } from '@/features/paginas/admin-inicio';
import { resumoDoPainel } from '@/features/paginas/admin-resumo';
import {
  getBanners,
  getCelulares,
  getConvenios,
  getEventos,
  getExternalLinks,
  getMedicos,
  getRamais,
  getSobreavisoVigente,
  getUsuariosAdmin,
} from '@/lib/data';
import { requireSession } from '@/lib/session';

export default async function AdminInicio() {
  const user = await requireSession('/admin');
  const secoes = SECOES_ADMIN.filter((s) => can(user.role, s.permissao));
  const [usuarios, convenios, medicos, ramais, celulares, sobreaviso, links, banners, eventos] =
    await Promise.all([
      can(user.role, 'user:read') ? getUsuariosAdmin() : Promise.resolve([]),
      getConvenios(),
      getMedicos(),
      getRamais(),
      getCelulares(),
      getSobreavisoVigente(),
      getExternalLinks(),
      getBanners(),
      getEventos(),
    ]);
  const resumo = resumoDoPainel({
    usuarios,
    convenios,
    medicos,
    ramais,
    celulares,
    sobreaviso,
    links,
    banners,
    eventos,
  });
  return <AdminInicioPagina secoes={secoes} resumo={resumo} />;
}
