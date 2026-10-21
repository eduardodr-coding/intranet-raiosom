import { parseUnidade, RamaisPagina } from '@/features/paginas/ramais';
import { getCelulares, getRamais, getSobreavisoVigente } from '@/lib/data';
import { textoParam } from '@/lib/url';

export const metadata = { title: 'Ramais e Contatos' };

export default async function Ramais({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const unidade = parseUnidade(sp.unidade);
  const q = textoParam(sp.q);
  // O filtro por texto acontece no navegador (instantâneo); a unidade vem do servidor.
  const [ramais, celulares, sobreaviso] = await Promise.all([
    getRamais({ unidade }),
    getCelulares(),
    getSobreavisoVigente(),
  ]);

  return (
    <RamaisPagina
      ramais={ramais}
      celulares={celulares}
      sobreaviso={sobreaviso}
      unidade={unidade}
      q={q}
    />
  );
}
