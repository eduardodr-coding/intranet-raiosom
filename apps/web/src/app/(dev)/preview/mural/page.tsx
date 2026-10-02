import { FlaskConical } from 'lucide-react';
import { notFound } from 'next/navigation';
import { parseCategoria } from '@/features/feed/categoria';
import { MuralHome } from '@/features/home/mural-home';
import {
  getBanners,
  getCelulares,
  getEventos,
  getExternalLinks,
  getPublicConfig,
  getRamais,
  getSobreavisoVigente,
} from '@/lib/data';
import { getSession } from '@/lib/session';
import { postsDeExemplo } from './exemplos';

export const metadata = { title: 'Pré-visualização do mural' };

/** Só em desenvolvimento: em produção a rota não existe. */
export default async function PreviewMural({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (process.env.NODE_ENV === 'production') notFound();

  const categoria = parseCategoria((await searchParams).categoria);
  const user = await getSession();
  const [banners, links, sobreaviso, celulares, ramais, eventos, config] = await Promise.all([
    getBanners(),
    getExternalLinks(),
    getSobreavisoVigente(),
    getCelulares({ destaque: true }),
    getRamais({ destaque: true }),
    getEventos(),
    getPublicConfig(),
  ]);
  const posts = postsDeExemplo().filter((p) => !categoria || p.categoria === categoria);

  return (
    <MuralHome
      user={user}
      posts={posts}
      categoria={categoria}
      banners={banners}
      links={links}
      sobreaviso={sobreaviso}
      celulares={celulares}
      ramais={ramais}
      eventos={eventos}
      maxTtlDays={config.postMaxTtlDays}
      base="/preview/mural"
      aviso={
        <p
          role="note"
          className="mb-4 flex items-center gap-2 rounded-control border border-warning bg-warning-soft px-3 py-2 text-[13px] leading-5 text-warning-ink"
        >
          <FlaskConical size={16} aria-hidden className="shrink-0" />
          Pré-visualização de desenvolvimento: as publicações abaixo são exemplos, não dados reais.
        </p>
      }
    />
  );
}
