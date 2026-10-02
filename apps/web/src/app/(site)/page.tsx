import { parseCategoria } from '@/features/feed/categoria';
import { MuralHome } from '@/features/home/mural-home';
import {
  getBanners,
  getCelulares,
  getEventos,
  getExternalLinks,
  getFeed,
  getPublicConfig,
  getRamais,
  getSobreavisoVigente,
} from '@/lib/data';
import { getSession } from '@/lib/session';

export default async function Inicio({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const categoria = parseCategoria((await searchParams).categoria);
  const user = await getSession();
  const [banners, links, sobreaviso, celulares, ramais, eventos, posts, config] = await Promise.all(
    [
      getBanners(),
      getExternalLinks(),
      getSobreavisoVigente(),
      getCelulares({ destaque: true }),
      getRamais({ destaque: true }),
      getEventos(),
      getFeed({ categoria, viewerUsername: user?.username ?? null }),
      getPublicConfig(),
    ],
  );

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
    />
  );
}
