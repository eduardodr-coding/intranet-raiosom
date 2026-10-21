import { can } from '@intranet/shared';
import { CorpoClinicoPagina } from '@/features/paginas/corpo-clinico';
import { getEspecialidades, getMedicos } from '@/lib/data';
import { getSession } from '@/lib/session';
import { textoParam } from '@/lib/url';

export const metadata = { title: 'Corpo Clínico' };

export default async function CorpoClinico({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = textoParam(sp.q);
  const especialidades = await getEspecialidades();
  const esp = especialidades.find((e) => e === sp.especialidade);
  const medicos = await getMedicos({ especialidade: esp, q });
  return (
    <CorpoClinicoPagina
      medicos={medicos}
      especialidades={especialidades}
      esp={esp}
      q={q}
      podeCadastrar={can((await getSession())?.role, 'directory:write')}
    />
  );
}
